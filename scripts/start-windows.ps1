# Run from the extracted project folder in PowerShell:
# powershell -ExecutionPolicy Bypass -File .\scripts\start-windows.ps1
$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '..'))
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host 'Please install Node.js first: https://nodejs.org' -ForegroundColor Yellow; exit 1 }
if (-not (Test-Path 'node_modules')) { Write-Host 'Installing required packages…'; npm install; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
if (-not (Test-Path '.env.local')) { Write-Host 'Backend not configured. Copy .env.example to .env.local before testing guest/admin login.' -ForegroundColor Yellow }
Write-Host 'Starting Marvin & Carmela Wedding at http://localhost:3000' -ForegroundColor Green
npm run dev
