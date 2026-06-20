# agenda-popup.ps1
# Genera HTA temporal con agenda y lo lanza via mshta.exe (tiene prioridad de primer plano nativa).

param(
    [int]$DiasAnticipacion = 7,
    [int]$Pantalla = 0
)

Add-Type -AssemblyName System.Windows.Forms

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
            if (-not $inFront) { $inFront = $true; continue } else { break }
        }
        if ($inFront -and $line -match '^([\w-]+):\s*(.+)$') {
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

$eventos = @($eventos | Sort-Object Fecha, Hora)

# --- Posicion: esquina superior derecha del monitor elegido ---
$screens   = [System.Windows.Forms.Screen]::AllScreens | Sort-Object { $_.Bounds.Left }
$target    = if ($Pantalla -lt $screens.Count) { $screens[$Pantalla] } else { $screens[0] }
$area      = $target.WorkingArea
$popW      = 340
$popH      = [Math]::Max(160, 90 + $eventos.Count * 44)
$posLeft   = $area.Right - $popW - 12
$posTop    = $area.Top + 12

# --- Color GCal por tipo/titulo ---
function Get-EventColor {
    param($tipo, $titulo)
    $t = $titulo.ToLower()
    if ($t -match 'medic|dentist|mecanico|doctor|farmac|oftalmolog') { return '#D50000' }  # Tomato
    if ($t -match 'examen|exam|logica|algebra|tic\b|uni\b|clase|estudio|apuntes') { return '#8E24AA' }  # Grape
    switch ($tipo) {
        'reunion'      { return '#3F51B5' }  # Blueberry
        'tarea'        { return '#F6BF26' }  # Banana
        'personal'     { return '#33B679' }  # Sage
        default        { return '#7986CB' }  # Lavanda
    }
}

# --- Estado temporal de cada evento (solo para eventos de hoy con hora) ---
$ahora       = Get-Date
$nextAsigned = $false

foreach ($ev in $eventos) {
    $state = 'future'
    if ($ev.Hora -and $ev.Fecha.Date -eq $hoy) {
        try {
            $evHora = [datetime]::ParseExact("$($ev.Fecha.ToString('yyyy-MM-dd')) $($ev.Hora)", 'yyyy-MM-dd HH:mm', $null)
            if ($evHora -lt $ahora) {
                $state = 'past'
            } elseif (-not $nextAsigned) {
                $state = 'next'
                $nextAsigned = $true
            }
        } catch { }
    }
    $ev | Add-Member -NotePropertyName State -NotePropertyValue $state -Force
}

# --- Construir filas HTML ---
$rowsHtml = ""
if ($eventos.Count -eq 0) {
    $rowsHtml = "<div class='empty'>Sin eventos proximos</div>"
} else {
    $diaActual = ""
    foreach ($ev in $eventos) {
        $diaLabel = if ($ev.Fecha.Date -eq $hoy) {
            "HOY"
        } elseif ($ev.Fecha.Date -eq $hoy.AddDays(1)) {
            "MANANA"
        } else {
            $ev.Fecha.ToString('ddd dd/MM').ToUpper()
        }

        if ($diaLabel -ne $diaActual) {
            $rowsHtml += "<div class='day-header'>$diaLabel</div>"
            $diaActual = $diaLabel
        }

        $prioBadge = if ($ev.Prioridad -eq 'alta') { "<span class='prio'>!</span>" } else { "<span class='prio-empty'></span>" }
        $hora      = if ($ev.Hora) { "<span class='hora'>$($ev.Hora)</span>" } else { "<span class='hora'>&nbsp;</span>" }
        $titulo    = [System.Security.SecurityElement]::Escape($ev.Titulo)
        $color     = Get-EventColor $ev.Tipo $ev.Titulo
        $dot       = "<span class='dot' style='background:$color'></span>"
        $stateClass = $ev.State
        $rowsHtml += "<div class='event $stateClass'>${dot}${prioBadge}${hora}<span class='titulo'>$titulo</span></div>"
    }
}

$fecha_header = "AGENDA  $($hoy.ToString('dd/MM'))"
if ($DiasAnticipacion -gt 0) { $fecha_header += " - $($limite.ToString('dd/MM'))" }

# --- HTA content ---
$hta = @"
<html>
<head>
<HTA:APPLICATION
  CAPTION="no"
  BORDER="dialog"
  BORDERSTYLE="normal"
  SINGLEINSTANCE="yes"
  WINDOWSTATE="normal"
  MAXIMIZEBUTTON="no"
  MINIMIZEBUTTON="no"
  SCROLL="no"
  SYSMENU="no"
/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; font-family:'Segoe UI',sans-serif; }
  body {
    background: #FFF9C4;
    color: #3E2700;
    padding: 0;
    user-select: none;
    overflow: hidden;
    position: relative;
  }
  #titlebar {
    background: #F9E84A;
    padding: 8px 10px 6px 10px;
    cursor: move;
    border-bottom: 1px solid #D4C200;
  }
  #titlebar span { font-weight: 700; font-size: 13px; letter-spacing: 0.5px; }
  #close {
    position: absolute;
    top: 2px; right: 4px;
    background: none; border: none; cursor: pointer;
    font-size: 18px; font-weight: 700; color: #7a5f00;
    padding: 2px 6px;
    line-height: 1;
    z-index: 99;
  }
  #close:hover { color: #c00; background: rgba(200,0,0,0.1); border-radius: 3px; }
  #body { padding: 8px 10px 10px; }
  .day-header {
    font-size: 10px; font-weight: 700; letter-spacing: 1px;
    color: #8a6800; margin: 10px 0 4px; text-transform: uppercase;
  }
  .day-header:first-child { margin-top: 2px; }
  .event {
    display: flex; align-items: center; gap: 10px;
    padding: 6px 2px; font-size: 13px; border-bottom: 1px solid #f0e060;
  }
  .dot { display:inline-block; width:10px; height:10px; border-radius:50%; min-width:10px; margin-right:2px; vertical-align:middle; }
  .prio { color: #cc0000; font-weight:900; font-size:14px; min-width:14px; text-align:center; }
  .prio-empty { min-width:14px; }
  .hora { font-size:12px; color:#7a5f00; min-width:58px; font-variant-numeric: tabular-nums; padding-right: 8px; border-right: 1px solid #d4c200; margin-right: 4px; }
  .titulo { flex:1; line-height:1.4; }
  .tipo { font-size:10px; color:#bba020; padding-left:6px; white-space:nowrap; }
  .empty { padding: 14px 0; color: #aaa; font-style: italic; font-size:13px; }
  .event.past { opacity: 0.45; }
  .event.past .titulo { text-decoration: line-through; color: #999; }
  .event.next { background: rgba(255,220,0,0.35); border-radius: 4px; padding-left: 4px; margin: 2px -4px; }
  .event.next .titulo { font-weight: 700; color: #3E2700; }
</style>
<script>
  window.onload = function() {
    window.resizeTo($popW, $popH);
    window.moveTo($posLeft, $posTop);
    window.focus();
  };
  function closeMe() { window.close(); }

  var ox, oy;
  function startDrag() {
    ox = window.event.clientX;
    oy = window.event.clientY;
    document.onmousemove = function() {
      window.moveBy(window.event.clientX - ox, window.event.clientY - oy);
    };
    document.onmouseup = function() {
      document.onmousemove = null;
      document.onmouseup = null;
    };
  }
</script>
</head>
<body>
  <div id="titlebar" onmousedown="startDrag()">
    <span>$fecha_header</span>
    <button id="close" onclick="closeMe()">x</button>
  </div>
  <div id="body">
    $rowsHtml
  </div>
</body>
</html>
"@

$tmpHta = Join-Path $agendaDir "agenda-popup.hta"
[System.IO.File]::WriteAllText($tmpHta, $hta, [System.Text.Encoding]::UTF8)

Add-Type -AssemblyName System.Windows.Forms
[System.Media.SystemSounds]::Asterisk.Play()

Start-Process "mshta.exe" -ArgumentList "`"$tmpHta`""
