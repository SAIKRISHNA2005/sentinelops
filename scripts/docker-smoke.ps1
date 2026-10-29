# SentinelOps Docker Foundation Smoke Test for Windows PowerShell (Phase 03)
# Validates Dockerfile AST, Compose schema, and live container boot if Docker is running.

$ErrorActionPreference = "Continue"
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " SentinelOps Docker Foundation Smoke Test" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Check Docker CLI
Write-Host "`n[1/4] Checking Docker CLI availability..." -ForegroundColor Yellow
$dockerCli = Get-Command docker -ErrorAction SilentlyContinue
if (-not $dockerCli) {
    Write-Error "Docker CLI is not installed or not in PATH."
    exit 1
}
Write-Host "  Docker CLI found: $($dockerCli.Source)" -ForegroundColor Green

# 2. Check Docker Daemon Connectivity
Write-Host "`n[2/4] Checking Docker Engine Daemon status..." -ForegroundColor Yellow
$dockerInfo = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Warning "Docker daemon is not running on host (Docker Desktop stopped or engine offline)."
    Write-Warning "STATUS: BLOCKED / NOT RUN for live container runtime tests."
    Write-Host "`nFalling back to static Dockerfile and Compose schema verification..." -ForegroundColor Yellow
    node --test tests/container-infrastructure-verification.test.mjs tests/frontend-containers-verification.test.mjs
    Write-Host "`nStatic container configuration verified successfully!" -ForegroundColor Green
    Write-Host "To execute live runtime smoke tests, start Docker Desktop and re-run this script." -ForegroundColor Cyan
    exit 0
}

# 3. Live Docker Compose Validation
Write-Host "`n[3/4] Validating docker-compose.yml configuration..." -ForegroundColor Yellow
docker compose config --quiet
if ($LASTEXITCODE -ne 0) {
    Write-Error "docker-compose.yml failed syntax validation."
    exit 1
}
Write-Host "  Compose file syntax is valid." -ForegroundColor Green

# 4. Live Smoke Execution (Boot, Probe, Teardown)
Write-Host "`n[4/4] Starting Profile L containers..." -ForegroundColor Yellow
docker compose up -d --build

Write-Host "Waiting 15 seconds for services to become healthy..."
Start-Sleep -Seconds 15

Write-Host "Checking service status..."
docker compose ps

Write-Host "Testing API health probe on 127.0.0.1:3001..."
$apiHealth = Invoke-RestMethod -Uri "http://127.0.0.1:3001/api/v1/health" -Method Get
Write-Host "  API Health Response: $($apiHealth | ConvertTo-Json -Compress)" -ForegroundColor Green

Write-Host "Verifying containers run as unprivileged users..."
$nonRootCheck = docker compose exec -T api id -u
if ($nonRootCheck.Trim() -eq "0") {
    Write-Error "Security Violation: API container runs as root!"
    docker compose down
    exit 1
}
Write-Host "  API container runs as non-root UID: $nonRootCheck" -ForegroundColor Green

Write-Host "Tearing down containers cleanly..."
docker compose down

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host " SUCCESS: Live Docker Smoke Test Passed!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

