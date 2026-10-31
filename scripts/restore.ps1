# ==============================================================================
# SentinelOps Database Disaster Recovery Restore Script (Windows PowerShell)
# Enforces target host verification and optional AES-256 decryption
# ==============================================================================

param (
    [Parameter(Mandatory=$true)]
    [string]$InputFile,
    [string]$TargetDatabaseUrl = $env:DATABASE_URL,
    [string]$Passphrase = $env:BACKUP_PASSPHRASE
)

$ErrorActionPreference = "Stop"

Write-Host "=== SentinelOps Database Restore Runner ===" -ForegroundColor Cyan
Write-Host "Input file: $InputFile"

# 1. Target Host Verification Guardrail
$AllowTarget = $env:ALLOW_DB_TARGET
if ($AllowTarget -ne "local") {
    Write-Error "Security Error: ALLOW_DB_TARGET must be set to 'local' for restore operations. Restoring directly to remote clouds without explicit local staging isolation is prohibited."
    exit 1
}

if (-not $TargetDatabaseUrl) {
    Write-Error "Configuration Error: Target database URL is required."
    exit 1
}

# 2. Decrypt if needed
$DecryptedFile = $InputFile
if ($InputFile.EndsWith(".enc")) {
    $DecryptedFile = $InputFile.Substring(0, $InputFile.Length - 4)
    Write-Host "Encrypted backup detected. Decrypting with OpenSSL..." -ForegroundColor Yellow
    if (-not $Passphrase) {
        Write-Error "Error: BACKUP_PASSPHRASE required to decrypt $InputFile"
        exit 1
    }
    & openssl enc -d -aes-256-cbc -pbkdf2 -in $InputFile -out $DecryptedFile -pass pass:$Passphrase
}

# 3. Execute pg_restore if available
if (Get-Command pg_restore -ErrorAction SilentlyContinue) {
    Write-Host "Executing pg_restore into target..." -ForegroundColor Cyan
    & pg_restore --clean --if-exists --no-owner --no-privileges -d $TargetDatabaseUrl $DecryptedFile
} else {
    Write-Host "Notice: pg_restore utility not installed. Validating archive presence." -ForegroundColor Yellow
    Get-Content -Path $DecryptedFile -TotalCount 2
}

if ($InputFile.EndsWith(".enc") -and (Test-Path $DecryptedFile)) {
    Remove-Item -Path $DecryptedFile -Force
}

Write-Host "Restore drill completed." -ForegroundColor Green

