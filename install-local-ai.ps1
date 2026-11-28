$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Lexora local AI setup" -ForegroundColor Cyan
Write-Host "This setup downloads software/model files. Consultation audio and case data are not uploaded."

if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
    Write-Host "Ollama is not installed. Install it from https://ollama.com/download/windows, then rerun this script." -ForegroundColor Yellow
    exit 1
}

Write-Host "Downloading the recommended local language model (about 2 GB, varies by build)..." -ForegroundColor Cyan
ollama pull qwen2.5:3b

$Backend = Join-Path $Root 'backend'
Set-Location $Backend
if (-not (Test-Path '.venv')) { py -3.12 -m venv .venv }
& '.\.venv\Scripts\python.exe' -m pip install --upgrade pip
& '.\.venv\Scripts\python.exe' -m pip install -r requirements.txt
if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }

Write-Host "\nSetup complete." -ForegroundColor Green
Write-Host "Whisper's multilingual 'small' model downloads on first audio processing and is cached locally."
Write-Host "Start the backend with backend\run.bat, then start the frontend with npm run dev in frontend."
