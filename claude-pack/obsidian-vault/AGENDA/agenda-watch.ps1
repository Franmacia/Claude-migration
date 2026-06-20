# agenda-watch.ps1
# Corre cada 5 minutos via Task Scheduler.
# Lanza popup si hay un evento hoy dentro de los proximos VentanaMinutos minutos.

param(
    [int]$Pantalla       = 1,
    [int]$VentanaMinutos = 20
)

$agendaDir = $PSScriptRoot
$ahora     = Get-Date
$hoy       = [datetime]::Today

function Get-Frontmatter {
    param([string]$Path)
    $lines = Get-Content $Path -Encoding UTF8
    $inFront = $false
    $data = @{}
    foreach ($line in $lines) {
        if ($line.Trim() -eq '---') {
            if (-not $inFront) { $inFront = $true; continue } else { break }
        }
        if ($inFront -and $line -match '^([\w-]+):\s*(.+)$') {
            $data[$Matches[1]] = $Matches[2].Trim()
        }
    }
    return $data
}

$disparar = $false

Get-ChildItem $agendaDir -Filter "*.md" | ForEach-Object {
    $fm = Get-Frontmatter $_.FullName
    if ($fm['fecha'] -and $fm['hora']) {
        try {
            $fecha = [datetime]::ParseExact($fm['fecha'], 'yyyy-MM-dd', $null)
            if ($fecha.Date -eq $hoy) {
                $evHora = [datetime]::ParseExact("$($fm['fecha']) $($fm['hora'])", 'yyyy-MM-dd HH:mm', $null)
                $minutos = ($evHora - $ahora).TotalMinutes
                if ($minutos -ge 0 -and $minutos -le $VentanaMinutos) {
                    $disparar = $true
                }
            }
        } catch { }
    }
}

if ($disparar) {
    $alreadyOpen = Get-Process mshta -ErrorAction SilentlyContinue
    if (-not $alreadyOpen) {
        Start-Process powershell.exe -ArgumentList "-ExecutionPolicy Bypass -WindowStyle Hidden -File `"$agendaDir\agenda-popup.ps1`" -DiasAnticipacion 0 -Pantalla $Pantalla" -WindowStyle Hidden
    }
}
