# URJASATHI Full-Stack Local Dev Launcher (Windows PowerShell 5.1)
# Starts FastAPI (port 8000) and Next.js (port 3000) in separate terminal windows.
# Use -UseRealBackend to start Next.js with NEXT_PUBLIC_USE_MOCKS=false.

param(
    [switch]$UseRealBackend = $true
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$BackendDir = Join-Path $RepoRoot "backend"

Write-Host "Starting URJASATHI FastAPI backend on http://localhost:8000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$BackendDir'; python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
)

if ($UseRealBackend) {
    $MockFlag = "false"
    Write-Host "Starting URJASATHI Next.js frontend in REAL API mode (NEXT_PUBLIC_USE_MOCKS=false) on http://localhost:3000 ..." -ForegroundColor Green
} else {
    $MockFlag = "true"
    Write-Host "Starting URJASATHI Next.js frontend in MOCK mode (NEXT_PUBLIC_USE_MOCKS=true) on http://localhost:3000 ..." -ForegroundColor Yellow
}

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$RepoRoot'; `$env:NEXT_PUBLIC_USE_MOCKS='$MockFlag'; `$env:NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS='true'; `$env:NEXT_PUBLIC_API_URL='http://localhost:8000'; npm run dev"
)

Write-Host "Both services launched. Demo credentials: operator@demo.urjasathi.in / demo123 | admin@demo.urjasathi.in / demo123 | consumer@demo.urjasathi.in / demo123" -ForegroundColor Gray
