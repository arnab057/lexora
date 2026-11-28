$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) { throw 'Ollama is not installed. Run install-local-ai.ps1 first.' }
Start-Process -FilePath 'ollama' -ArgumentList 'serve' -WindowStyle Hidden -ErrorAction SilentlyContinue
Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'run.bat' -WorkingDirectory (Join-Path $Root 'backend')
Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm install && npm run dev -- --host 127.0.0.1' -WorkingDirectory (Join-Path $Root 'frontend')
Start-Sleep -Seconds 3
Start-Process 'http://localhost:5173'
