# voice-recordatorio.ps1
# Wake engine: RecognizeAsync continuo (cero polling).
# Dictado: engine fresco por cada grabacion.

param([string]$AgendaFolder = "$PSScriptRoot")

Add-Type -AssemblyName System.Speech

# ---------- Config ----------
$WakePhrases   = @("recordatorio de fran", "recordatorio fran")
$Locale        = "es-ES"
$ConfidenceMin = 0.45
$DictTimeoutSec = 12
# ----------------------------

# Usar reconocedor del sistema (el que Windows Speech Recognition usa)
# Evita fallos si es-ES no esta instalado como paquete de voz separado
$recognizers = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()
$esRecognizer = $recognizers | Where-Object { $_.Culture.Name -like "es*" } | Select-Object -First 1
$culture = if ($esRecognizer) { [System.Globalization.CultureInfo]::new($esRecognizer.Culture.Name) } else { $null }

function New-SpeechEngine {
    if ($script:esRecognizer) {
        try   { return New-Object System.Speech.Recognition.SpeechRecognitionEngine($script:esRecognizer) }
        catch {}
    }
    return New-Object System.Speech.Recognition.SpeechRecognitionEngine
}

# Wake grammar
$choices = New-Object System.Speech.Recognition.Choices
foreach ($p in $WakePhrases) { $choices.Add($p) }
$wakeGrammar = New-Object System.Speech.Recognition.Grammar(
    (New-Object System.Speech.Recognition.GrammarBuilder($choices))
)

# TTS
try {
    $synth  = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $voices = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like "es*" }
    if ($voices) { $synth.SelectVoice($voices[0].VoiceInfo.Name) }
    $ttsOk  = $true
} catch { $ttsOk = $false }

function Speak([string]$t) {
    if ($ttsOk) { try { $synth.SpeakAsync($t) | Out-Null } catch {} }
}
function Beep-Ok   { [Console]::Beep(880,100); Start-Sleep -ms 60; [Console]::Beep(1100,100) }
function Beep-Fail { [Console]::Beep(440,300) }

function Save-Recordatorio([string]$Text) {
    $fecha = Get-Date -Format "yyyy-MM-dd"
    $hora  = Get-Date -Format "HH:mm"
    $slug  = $Text.ToLower() `
        -replace '[áàä]','a' -replace '[éèë]','e' -replace '[íìï]','i' `
        -replace '[óòö]','o' -replace '[úùü]','u' -replace 'ñ','n' `
        -replace '[^\w\s]','' -replace '\s+','-'
    if ($slug.Length -gt 35) { $slug = $slug.Substring(0,35).TrimEnd('-') }

    $file = "$fecha-voice-$slug.md"
    $path = Join-Path $AgendaFolder $file
    $i = 1
    while (Test-Path $path) {
        $file = "$fecha-voice-$slug-$i.md"; $path = Join-Path $AgendaFolder $file; $i++
    }
    @"
---
fecha: $fecha
hora: $hora
titulo: $Text
tipo: recordatorio
prioridad: media
source: voice
---
"@ | Set-Content -Path $path -Encoding UTF8
    return $file
}

# ---------- Wake engine: siempre activo ----------
$wakeEvent  = New-Object System.Threading.ManualResetEventSlim($false)
$wakeEngine = New-SpeechEngine
$wakeEngine.SetInputToDefaultAudioDevice()
$wakeEngine.LoadGrammar($wakeGrammar)

$wakeEngine.add_SpeechRecognized({
    param($s,$e)
    if ($e.Result.Confidence -ge $script:ConfidenceMin) {
        $script:wakeEvent.Set()
    }
})

$wakeEngine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)

Write-Host ""
Write-Host "  Voice Recordatorio activo" -ForegroundColor Green
Write-Host "  Di: 'Recordatorio de Fran'" -ForegroundColor Cyan
Write-Host "  Ctrl+C para salir" -ForegroundColor DarkGray
Write-Host ""

try {
    while ($true) {
        # Bloquea sin CPU hasta que llegue la frase
        $wakeEvent.Wait()
        $wakeEvent.Reset()

        # Parar wake engine mientras grabamos
        $wakeEngine.RecognizeAsyncStop()

        Beep-Ok
        Write-Host "$(Get-Date -Format 'HH:mm:ss')  Habla tu recordatorio..." -ForegroundColor Yellow

        # Engine fresco para dictado
        $de = New-SpeechEngine
        $de.SetInputToDefaultAudioDevice()
        $de.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
        $de.InitialSilenceTimeout      = [TimeSpan]::FromSeconds(4)
        $de.EndSilenceTimeout          = [TimeSpan]::FromSeconds(1.5)
        $de.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromSeconds(2)

        $dict = $null
        try   { $dict = $de.Recognize([TimeSpan]::FromSeconds($DictTimeoutSec)) }
        finally { $de.Dispose() }

        if ($dict -and $dict.Text.Trim() -ne "") {
            $saved = Save-Recordatorio $dict.Text.Trim()
            Write-Host "$(Get-Date -Format 'HH:mm:ss')  [$($dict.Text)]  ->  $saved" -ForegroundColor Cyan
            Speak "Guardado"
        } else {
            Write-Host "$(Get-Date -Format 'HH:mm:ss')  Sin audio." -ForegroundColor DarkGray
            Beep-Fail
        }

        # Reanudar escucha de wake word
        $wakeEngine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
    }
} finally {
    try { $wakeEngine.RecognizeAsyncCancel() } catch {}
    $wakeEngine.Dispose()
}
