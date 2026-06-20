# gcal-sync.ps1 -- Sync bidireccional: Google Calendar <-> AGENDA folder
# Primera ejecucion: abre browser para OAuth. Siguientes: silencioso.

param(
    [int]$DiasAnticipacion = 30
)

$ClientId     = "REDACTED_GOOGLE_CLIENT_ID"
$ClientSecret = "REDACTED_GOOGLE_CLIENT_SECRET"
$TokenFile    = "$PSScriptRoot\gcal-token.json"
$AgendaDir    = $PSScriptRoot
$RedirectUri  = "http://127.0.0.1:42813/callback"
$Timezone     = "Europe/Madrid"

# â”€â”€ Auth â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Get-NewTokens {
    $scope   = "https://www.googleapis.com/auth/calendar"
    $authUrl = "https://accounts.google.com/o/oauth2/v2/auth?" +
        "client_id=$ClientId&redirect_uri=$([uri]::EscapeDataString($RedirectUri))" +
        "&response_type=code&scope=$([uri]::EscapeDataString($scope))" +
        "&access_type=offline&prompt=consent"

    Write-Host "Abriendo navegador para autorizar Google Calendar..."
    Start-Process $authUrl

    $listener = [System.Net.HttpListener]::new()
    $listener.Prefixes.Add("http://127.0.0.1:42813/")
    $listener.Start()
    Write-Host "Esperando respuesta de Google..."
    $context = $listener.GetContext()

    $query = [System.Web.HttpUtility]::ParseQueryString($context.Request.Url.Query)
    $code  = $query["code"]

    try {
        $resp  = $context.Response
        $html  = "<html><body><h2>Autorizado. Puedes cerrar esta pestana.</h2></body></html>"
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($html)
        $resp.ContentLength64 = $bytes.Length
        $resp.OutputStream.Write($bytes, 0, $bytes.Length)
        $resp.Close()
    } catch {}
    $listener.Stop()

    $body = @{
        code          = $code
        client_id     = $ClientId
        client_secret = $ClientSecret
        redirect_uri  = $RedirectUri
        grant_type    = "authorization_code"
    }
    return Invoke-RestMethod -Uri "https://oauth2.googleapis.com/token" -Method Post -Body $body
}

function Get-AccessToken {
    if (-not (Test-Path $TokenFile)) {
        $tokens = Get-NewTokens
        @{ refresh_token = $tokens.refresh_token } | ConvertTo-Json | Set-Content $TokenFile -Encoding utf8
        return $tokens.access_token
    }
    $saved = Get-Content $TokenFile | ConvertFrom-Json
    $body  = @{
        client_id     = $ClientId
        client_secret = $ClientSecret
        refresh_token = $saved.refresh_token
        grant_type    = "refresh_token"
    }
    return (Invoke-RestMethod -Uri "https://oauth2.googleapis.com/token" -Method Post -Body $body).access_token
}

# â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function ConvertTo-Kebab($text) {
    $text = $text.ToLower()
    $text = $text -replace '[aÃ Ã¡Ã¤Ã¢Ã£]','a' -replace '[eÃ¨Ã©Ã«Ãª]','e' -replace '[iÃ¬Ã­Ã¯Ã®]','i' `
                  -replace '[oÃ²Ã³Ã¶Ã´Ãµ]','o' -replace '[uÃ¹ÃºÃ¼Ã»]','u' -replace '[n]','n' -replace '[c]','c'
    $text = $text -replace '[^a-z0-9\s-]',''
    $text = $text -replace '\s+','-' -replace '-+','-'
    return $text.Trim('-')
}

function Get-TipoFromTitle($title) {
    $t = $title.ToLower()
    if ($t -match 'reunion|meeting|call|llamada|sync|standup') { return 'reunion' }
    if ($t -match 'entregar|informe|review|deploy|release')    { return 'tarea'   }
    if ($t -match 'medico|dentista|doctor|gym|cena|cumple')    { return 'personal' }
    return 'recordatorio'
}

function Get-ColorId($titulo, $tipo) {
    $t = $titulo.ToLower()
    if ($t -match 'medico|dentista|doctor|hospital|cita|salud|farmacia|vacuna|mecanico') { return "1"  } # Tomato - rojo
    if ($t -match 'examen|exam|uni|universidad|clase|estudio|tfg|tfm|actividades')       { return "10" } # Grape - morado
    if ($tipo -eq 'reunion')  { return "8" } # Blueberry - azul oscuro
    if ($tipo -eq 'tarea')    { return "4" } # Banana - amarillo
    if ($tipo -eq 'personal') { return "5" } # Sage - verde
    return "9"                               # Lavender - default
}

function Read-Frontmatter($filepath) {
    $lines   = Get-Content $filepath -Encoding utf8
    $fm      = @{}
    $inBlock = $false
    foreach ($line in $lines) {
        if ($line -eq '---') {
            if (-not $inBlock) { $inBlock = $true; continue } else { break }
        }
        if ($inBlock -and $line -match '^([\w-]+):\s*(.*)$') {
            $fm[$matches[1]] = $matches[2].Trim()
        }
    }
    return $fm
}

function Add-FrontmatterFields($filepath, $fields) {
    $lines   = Get-Content $filepath -Encoding utf8
    $result  = [System.Collections.Generic.List[string]]::new()
    $inBlock = $false
    $closed  = $false
    foreach ($line in $lines) {
        if ($line -eq '---' -and -not $inBlock) {
            $inBlock = $true
            $result.Add($line)
            continue
        }
        if ($line -eq '---' -and $inBlock -and -not $closed) {
            foreach ($kv in $fields.GetEnumerator()) {
                $result.Add("$($kv.Key): $($kv.Value)")
            }
            $closed = $true
        }
        $result.Add($line)
    }
    $result | Set-Content $filepath -Encoding utf8
}

# â”€â”€ GCal -> AGENDA (pull) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Build-MdContent($ev, $fecha, $hora, $calName) {
    $titulo   = if ($ev.summary) { $ev.summary } else { "Sin titulo" }
    $horaLine = if ($hora)    { "`nhora: $hora" }       else { "" }
    $calLine  = if ($calName) { "`ncalendario: $calName" } else { "" }
    $desc     = if ($ev.description) { "`n$($ev.description)" } else { "" }
    return "---`nfecha: $fecha$horaLine`ntitulo: $titulo`ntipo: $(Get-TipoFromTitle $titulo)`nprioridad: media`nsource: google-calendar$calLine`ngcal-id: $($ev.id)`n---$desc"
}

function Sync-GCalToAgenda($AccessToken) {
    $today   = (Get-Date).Date
    $nowUtc  = $today.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $endUtc  = $today.AddDays($DiasAnticipacion).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
    $headers = @{ Authorization = "Bearer $AccessToken" }

    # Fetch all calendars (fallback to primary if scope insuficiente)
    try {
        $calList = (Invoke-RestMethod -Uri "https://www.googleapis.com/calendar/v3/users/me/calendarList" -Headers $headers).items
    } catch {
        Write-Host "  [warn] No se pudo listar calendarios, usando primary. Re-autentica para multicalendario."
        $calList = @([PSCustomObject]@{ id = "primary"; summary = "primary" })
    }

    $allEvents  = [System.Collections.Generic.List[PSObject]]::new()
    $eventCalMap = @{}
    foreach ($cal in $calList) {
        $calUrl = "https://www.googleapis.com/calendar/v3/calendars/$([uri]::EscapeDataString($cal.id))/events" +
                  "?timeMin=$nowUtc&timeMax=$endUtc&singleEvents=true&orderBy=startTime&maxResults=100"
        try {
            $calEvents = (Invoke-RestMethod -Uri $calUrl -Headers $headers).items
            foreach ($ev in $calEvents) {
                if ($ev.id -and -not $eventCalMap.ContainsKey($ev.id)) {
                    $allEvents.Add($ev)
                    $eventCalMap[$ev.id] = $cal.summary
                }
            }
        } catch {}
    }
    $events = $allEvents

    # Map gcal-id -> event for quick lookup
    $gcalMap = @{}
    foreach ($ev in $events) { if ($ev.id) { $gcalMap[$ev.id] = $ev } }

    # Map gcal-id -> filepath for ALL .md files (evita duplicados de eventos ya pusheados)
    $existingMd = @{}
    Get-ChildItem $AgendaDir -Filter "*.md" | ForEach-Object {
        $fm = Read-Frontmatter $_.FullName
        if ($fm['gcal-id']) {
            $existingMd[$fm['gcal-id']] = $_.FullName
        }
    }

    $created = 0; $updated = 0; $deleted = 0

    # Create or update
    foreach ($ev in $events) {
        if ($ev.start.dateTime) {
            $dt    = [datetime]$ev.start.dateTime
            $fecha = $dt.ToString("yyyy-MM-dd")
            $hora  = $dt.ToString("HH:mm")
        } else {
            $fecha = $ev.start.date
            $hora  = $null
        }
        $titulo  = if ($ev.summary) { $ev.summary } else { "Sin titulo" }
        $calName = $eventCalMap[$ev.id]
        $content = Build-MdContent $ev $fecha $hora $calName

        if ($existingMd.ContainsKey($ev.id)) {
            $filepath     = $existingMd[$ev.id]
            $gcalUpdated  = [datetime]$ev.updated
            $mdModified   = (Get-Item $filepath).LastWriteTime
            if ($gcalUpdated -gt $mdModified) {
                Set-Content $filepath $content -Encoding utf8
                Write-Host "  [pull] ~ $titulo ($fecha) [$calName]"
                $updated++
            }
        } else {
            $kebab    = ConvertTo-Kebab $titulo
            $filename = "$fecha-gcal-$kebab.md"
            $filepath = Join-Path $AgendaDir $filename
            Set-Content $filepath $content -Encoding utf8
            Write-Host "  [pull] + $filename [$calName]"
            $created++
        }
    }

    # Delete orphans: gcal .md files within sync window whose event no longer exists in GCal
    foreach ($gcalId in $existingMd.Keys) {
        if (-not $gcalMap.ContainsKey($gcalId)) {
            $filepath  = $existingMd[$gcalId]
            $fm        = Read-Frontmatter $filepath
            $eventDate = try { [datetime]$fm['fecha'] } catch { $null }
            if ($eventDate -and $eventDate -ge $today -and $eventDate -le $today.AddDays($DiasAnticipacion)) {
                Remove-Item $filepath -Force
                Write-Host "  [pull] x deleted orphan: $($fm['titulo']) ($($fm['fecha']))"
                $deleted++
            }
        }
    }

    Write-Host "  Pull: +$created nuevos / ~$updated actualizados / x$deleted borrados"
}

# â”€â”€ AGENDA -> GCal (push) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function Sync-AgendaToGCal($AccessToken) {
    $headers = @{
        Authorization  = "Bearer $AccessToken"
        "Content-Type" = "application/json"
    }
    $url   = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
    $count = 0; $patched = 0

    # PATCH color en eventos ya subidos
    Get-ChildItem $AgendaDir -Filter "*.md" | ForEach-Object {
        $fm = Read-Frontmatter $_.FullName
        if ($fm['source'] -ne 'agenda-local') { return }
        if (-not $fm['gcal-id'])              { return }
        if (-not $fm['titulo'])               { return }
        $colorId   = Get-ColorId $fm['titulo'] $fm['tipo']
        $patchBody = @{ colorId = $colorId } | ConvertTo-Json
        try {
            Invoke-RestMethod -Uri "$url/$($fm['gcal-id'])" -Method Patch -Headers $headers -Body $patchBody | Out-Null
            $patched++
        } catch {}
    }

    Get-ChildItem $AgendaDir -Filter "*.md" | ForEach-Object {
        $fm = Read-Frontmatter $_.FullName

        if (-not $fm['fecha'])                   { return }
        if ($fm['source'] -eq 'google-calendar') { return }
        if ($fm['gcal-id'])                      { return }

        $fecha  = $fm['fecha']
        $titulo = $fm['titulo']
        if (-not $titulo) { return }

        if ($fm['hora']) {
            $startDt = "$($fecha)T$($fm['hora']):00"
            $endDt   = ([datetime]"$startDt").AddHours(1).ToString("yyyy-MM-ddTHH:mm:ss")
            $start   = @{ dateTime = $startDt; timeZone = $Timezone }
            $end     = @{ dateTime = $endDt;   timeZone = $Timezone }
        } else {
            $nextDay = ([datetime]$fecha).AddDays(1).ToString("yyyy-MM-dd")
            $start   = @{ date = $fecha }
            $end     = @{ date = $nextDay }
        }

        $colorId = Get-ColorId $titulo $fm['tipo']
        $body    = @{ summary = $titulo; start = $start; end = $end; colorId = $colorId } | ConvertTo-Json -Depth 5
        try {
            $created = Invoke-RestMethod -Uri $url -Method Post -Headers $headers -Body $body
            try {
                Add-FrontmatterFields $_.FullName @{ "gcal-id" = $created.id; "source" = "agenda-local" }
                Write-Host "  [push] + $titulo ($fecha)"
                $count++
            } catch {
                # File locked -- rollback GCal event to avoid duplicates on next run
                try { Invoke-RestMethod -Uri "$url/$($created.id)" -Method Delete -Headers $headers | Out-Null } catch {}
                Write-Host "  [push] SKIP $titulo - fichero bloqueado, cierra en Obsidian y reintenta"
            }
        } catch {
            Write-Host "  [push] ERROR $titulo"
        }
    }
    Write-Host "  Push: +$count nuevos / colores actualizados: $patched"
}

# â”€â”€ Main â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

Add-Type -AssemblyName System.Web

Write-Host "=== gcal-sync: sincronizacion bidireccional ==="

try {
    $token = Get-AccessToken
    Sync-GCalToAgenda $token
    Sync-AgendaToGCal $token
    Write-Host "=== Sync completado ==="
} catch {
    Write-Error "Error en sync: $($_.Exception.Message) | $($_.ScriptStackTrace)"
}
