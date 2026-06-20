# Lanza voice-recordatorio.ps1 como proceso oculto en background
$script = Join-Path $PSScriptRoot "voice-recordatorio.ps1"
Start-Process powershell.exe `
    -ArgumentList "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$script`"" `
    -WindowStyle Hidden
Write-Host "Voice Recordatorio iniciado en background." -ForegroundColor Green
