# voice-debug.ps1 - diagnostica speech recognition

Add-Type -AssemblyName System.Speech

Write-Host "`n=== Reconocedores instalados ===" -ForegroundColor Cyan
[System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers() |
    Select-Object Id, Description, @{N="Culture";E={$_.Culture}} | Format-Table -AutoSize

Write-Host "=== Test microfono + dictado (habla durante 15s) ===" -ForegroundColor Cyan

$e = New-Object System.Speech.Recognition.SpeechRecognitionEngine
$e.SetInputToDefaultAudioDevice()
$e.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
$e.InitialSilenceTimeout      = [TimeSpan]::FromSeconds(10)
$e.EndSilenceTimeout          = [TimeSpan]::FromSeconds(1)

$e.add_AudioLevelUpdated({
    param($s,$ev)
    # solo mostrar si hay sonido
    if ($ev.AudioLevel -gt 5) {
        Write-Host "  mic nivel: $($ev.AudioLevel)" -ForegroundColor DarkGray
    }
})
$e.add_SpeechDetected({
    Write-Host "  [SONIDO DETECTADO]" -ForegroundColor Yellow
})
$e.add_SpeechRecognized({
    param($s,$ev)
    Write-Host "  RECONOCIDO (conf $([Math]::Round($ev.Result.Confidence,2))): '$($ev.Result.Text)'" -ForegroundColor Green
})
$e.add_SpeechRecognitionRejected({
    param($s,$ev)
    Write-Host "  RECHAZADO (conf muy baja): '$($ev.Result.Text)'" -ForegroundColor Red
})

$e.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
Write-Host "Habla 'Recordatorio de Fran' ahora..." -ForegroundColor White
Start-Sleep -Seconds 15
$e.RecognizeAsyncCancel()
$e.Dispose()
Write-Host "`nFin del test." -ForegroundColor Cyan
