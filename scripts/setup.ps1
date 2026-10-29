# SentinelOps Developer Setup Script for Windows PowerShell (Spec §18.4)
Write-Host "=== SentinelOps Environment Setup ===" -ForegroundColor Cyan

# 1. Check Node.js
$nodeVer = node -v
Write-Host "[1/4] Node.js version: $nodeVer" -ForegroundColor Green
if (-not $nodeVer.StartsWith("v24")) {
    Write-Warning "Node.js 24.x LTS is required by ADR-0002. Detected $nodeVer."
}

# 2. Check pnpm
$pnpmVer = pnpm -v
Write-Host "[2/4] pnpm version: $pnpmVer" -ForegroundColor Green

# 3. Install Workspace Dependencies
Write-Host "[3/4] Running pnpm install..." -ForegroundColor Cyan
pnpm install

# 4. Copy .env if missing
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "[4/4] Created .env from .env.example" -ForegroundColor Green
} else {
    Write-Host "[4/4] .env already exists" -ForegroundColor Gray
}

Write-Host "=== Setup Complete! You are ready to develop. ===" -ForegroundColor Cyan

