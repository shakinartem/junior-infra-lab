# Install.ps1 — поставить и запустить тренажёр TeAIcher у себя (Windows).
#   .\install.ps1               # локально на 127.0.0.1:8890 (без ИИ-моста)
#   .\install.ps1 -WithAi      # + ИИ-мост
#   .\install.ps1 -Docker      # запустить в Docker (порт 8890)
# Env: HOST / PORT задают адрес статики.

param(
    [switch]$WithAi,
    [switch]$Docker
)

$ErrorActionPreference = "Stop"
$ROOT = Split-Path -Parent $MyInvocation.MyCommand.Path
$Host = if ($env:HOST) { $env:HOST } else { "127.0.0.1" }
$Port = if ($env:PORT) { $env:PORT } else { "8890" }

if ($Docker) {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Error "docker не найден — поставь Docker Desktop"
        exit 1
    }
    docker run --rm -p "$Port:8890" -v "${ROOT}:/app:ro" -w /app `
        python:3.12-slim python serve.py --no-ai --host 0.0.0.0
    exit 0
}

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Error "python не найден — поставь Python 3.10+"
    exit 1
}

$Flags = @("--host", $Host, "--port", $Port)
if (-not $WithAi) { $Flags += "--no-ai" }

Set-Location $ROOT
python serve.py @Flags
