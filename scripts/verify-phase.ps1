# SentinelOps Monorepo Phase Verification Script for Windows PowerShell
# Traceability: Phase 02 Acceptance Gate, Spec §18.4

$ErrorActionPreference = "Stop"
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " SentinelOps Universal Phase Verification Suite" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Toolchain Check
Write-Host "`n[1/5] Checking Toolchain Versions..." -ForegroundColor Yellow
$nodeVersion = node -v
$pnpmVersion = pnpm -v
Write-Host "  Node.js : $nodeVersion" -ForegroundColor Green
Write-Host "  pnpm    : $pnpmVersion" -ForegroundColor Green

# 2. Check Gitignore Rules
Write-Host "`n[2/5] Running Gitignore Rule Verification..." -ForegroundColor Yellow
node scripts/check-gitignore.mjs
if ($LASTEXITCODE -ne 0) { throw "Gitignore check failed" }

# 3. Check Documentation Integrity
Write-Host "`n[3/5] Checking Documentation Links & Placeholders..." -ForegroundColor Yellow
node scripts/check-docs.mjs
if ($LASTEXITCODE -ne 0) { throw "Docs check failed" }

# 4. Run Automated Test Suites
Write-Host "`n[4/5] Running All Automated Test Suites (Native Node Runner)..." -ForegroundColor Yellow
node --test tests/*.test.mjs
if ($LASTEXITCODE -ne 0) { throw "Test suite execution failed" }

# 5. Security & Zero-Secrets Scan
Write-Host "`n[5/5] Performing Zero-Secrets Working Tree Scan..." -ForegroundColor Yellow
$scannedFiles = Get-ChildItem -Path . -Recurse -File | Where-Object {
    $_.FullName -notmatch '[\\/](node_modules|\.git|\.next|dist|build|\.pnpm-store|tests|scripts)[\\/]' -and
    ($_.Name -notmatch '^\.env' -or $_.Name -like '*.example') -and
    $_.Extension -notin @('.log', '.dump', '.gz', '.png', '.ico')
}

$secretMatches = $scannedFiles | Select-String -Pattern "AKIA[0-9A-Z]{16}|ghp_[0-9a-zA-Z]{36}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----" -ErrorAction SilentlyContinue

if ($secretMatches) {
    Write-Error "CRITICAL: Live credentials or private keys detected in working directory!"
    $secretMatches | ForEach-Object { Write-Host "  $($_.Path):$($_.LineNumber)" -ForegroundColor Red }
    exit 1
} else {
    Write-Host "  Scanned $($scannedFiles.Count) source files. Zero secrets detected." -ForegroundColor Green
}

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host " SUCCESS: All Phase Verification Checks Passed Cleanly!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
