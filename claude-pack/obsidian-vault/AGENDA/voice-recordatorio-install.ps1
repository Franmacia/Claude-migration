# voice-recordatorio-install.ps1
# Instala VoiceRecordatorio en carpeta Startup del usuario (sin admin).

$scriptPath   = Join-Path $PSScriptRoot "voice-recordatorio.ps1"
$startupFolder = [System.Environment]::GetFolderPath("Startup")
$shortcutPath  = Join-Path $startupFolder "VoiceRecordatorio.lnk"

if (-not (Test-Path $scriptPath)) {
    Write-Error "No se encuentra $scriptPath"
    exit 1
}

# Crear shortcut que lanza PowerShell oculto
$shell     = New-Object -ComObject WScript.Shell
$shortcut  = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath  = "powershell.exe"
$shortcut.Arguments   = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$scriptPath`""
$shortcut.WindowStyle = 7   # minimizado/oculto
$shortcut.Description = "Voice Recordatorio - escucha Recordatorio de Fran"
$shortcut.Save()

Write-Host ""
Write-Host "Instalado en: $shortcutPath" -ForegroundColor Green
Write-Host "Arrancara automaticamente en cada login." -ForegroundColor Cyan

# Lanzar ahora mismo sin esperar al proximo login
Start-Process powershell.exe `
    -ArgumentList "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$scriptPath`"" `
    -WindowStyle Hidden

Write-Host "Corriendo en background ahora." -ForegroundColor White
Write-Host "Di 'Recordatorio de Fran' para probar." -ForegroundColor Yellow
