# agenda-notify.ps1
# Lee ficheros .md de AGENDA/ y manda toast notifications de Windows para hoy y proximos dias.

param(
    [int]$DiasAnticipacion = 1
)

$agendaDir = $PSScriptRoot
$hoy       = [datetime]::Today
$limite    = $hoy.AddDays($DiasAnticipacion)

function Get-Frontmatter {
    param([string]$Path)
    $lines = Get-Content $Path -Encoding UTF8
    $inFront = $false
    $data = @{}
    foreach ($line in $lines) {
        if ($line.Trim() -eq '---') {
            if (-not $inFront) { $inFront = $true; continue }
            else { break }
        }
        if ($inFront -and $line -match '^(\w+):\s*(.+)$') {
            $data[$Matches[1]] = $Matches[2].Trim()
        }
    }
    return $data
}

$eventos = @()
Get-ChildItem $agendaDir -Filter "*.md" | ForEach-Object {
    $fm = Get-Frontmatter $_.FullName
    if ($fm['fecha']) {
        try {
            $fecha = [datetime]::ParseExact($fm['fecha'], 'yyyy-MM-dd', $null)
            if ($fecha -ge $hoy -and $fecha -le $limite) {
                $eventos += [PSCustomObject]@{
                    Fecha     = $fecha
                    Hora      = if ($fm['hora'])      { $fm['hora'] }      else { '' }
                    Titulo    = if ($fm['titulo'])    { $fm['titulo'] }    else { $_.BaseName }
                    Tipo      = if ($fm['tipo'])      { $fm['tipo'] }      else { 'recordatorio' }
                    Prioridad = if ($fm['prioridad']) { $fm['prioridad'] } else { 'media' }
                }
            }
        } catch { }
    }
}

if ($eventos.Count -eq 0) {
    Write-Host "Sin eventos proximos."
    exit 0
}

$eventos = @($eventos | Sort-Object Fecha, Hora)

Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType=WindowsRuntime]
[void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType=WindowsRuntime]

function Send-Toast {
    param([string]$Titulo, [string]$Cuerpo)
    $AppId = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
    $xml = "<toast><visual><binding template='ToastGeneric'><text>" +
           [System.Security.SecurityElement]::Escape($Titulo) +
           "</text><text>" +
           [System.Security.SecurityElement]::Escape($Cuerpo) +
           "</text></binding></visual></toast>"
    $doc = [Windows.Data.Xml.Dom.XmlDocument]::new()
    $doc.LoadXml($xml)
    $toast = [Windows.UI.Notifications.ToastNotification]::new($doc)
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($AppId).Show($toast)
}

$lineas = $eventos | ForEach-Object {
    $diaLabel = if ($_.Fecha.Date -eq $hoy) {
        "HOY"
    } elseif ($_.Fecha.Date -eq $hoy.AddDays(1)) {
        "MANANA"
    } else {
        $_.Fecha.ToString('dd/MM')
    }
    $horaLabel = if ($_.Hora) { " $($_.Hora)" } else { "" }
    "$diaLabel$horaLabel - $($_.Titulo)"
}

$cuerpoResumen = $lineas -join "`n"
Send-Toast -Titulo "Agenda Fran ($($eventos.Count) eventos)" -Cuerpo $cuerpoResumen

$eventos | Where-Object { $_.Fecha.Date -eq $hoy -and $_.Prioridad -eq 'alta' } | ForEach-Object {
    $horaLabel = if ($_.Hora) { "$($_.Hora) - " } else { "" }
    Send-Toast -Titulo "[HOY] $($_.Titulo)" -Cuerpo "$horaLabel$($_.Tipo)"
}

Write-Host "Notificaciones enviadas: $($eventos.Count) eventos."
