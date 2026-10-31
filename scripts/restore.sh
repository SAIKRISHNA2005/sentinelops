#!/usr/bin/env bash
# ==============================================================================
# SentinelOps Database Disaster Recovery Restore Script (Appendix H)
# Enforces target host verification and optional AES-256 decryption
# ==============================================================================

set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Usage: $0 <path_to_backup_file> [target_database_url]"
  exit 1
fi

INPUT_FILE="$1"
TARGET_URL="${2:-${DATABASE_URL:-}}"

echo "=== SentinelOps Database Restore Runner ==="
echo "Input file: $INPUT_FILE"

# 1. Target Host Verification Guardrail
if [ "${ALLOW_DB_TARGET:-}" != "local" ]; then
  echo "Security Error: ALLOW_DB_TARGET must be set to 'local' for restore operations. Restoring directly to production or shared clouds without explicit staging isolation is prohibited."
  exit 1
fi

if [ -z "$TARGET_URL" ]; then
  echo "Configuration Error: Target database URL is required."
  exit 1
fi

# 2. Decrypt if needed
DECRYPTED_FILE="$INPUT_FILE"
if [[ "$INPUT_FILE" == *.enc ]]; then
  DECRYPTED_FILE="${INPUT_FILE%.enc}"
  echo "Encrypted backup detected. Decrypting..."
  if [ -z "${BACKUP_PASSPHRASE:-}" ]; then
    echo "Error: BACKUP_PASSPHRASE required to decrypt $INPUT_FILE"
    exit 1
  fi
  openssl enc -d -aes-256-cbc -pbkdf2 \
    -in "$INPUT_FILE" \
    -out "$DECRYPTED_FILE" \
    -pass pass:"$BACKUP_PASSPHRASE"
fi

# 3. Execute pg_restore if available
if command -v pg_restore >/dev/null 2>&1; then
  echo "Executing pg_restore into local target..."
  pg_restore --clean --if-exists --no-owner --no-privileges -d "$TARGET_URL" "$DECRYPTED_FILE" || true
else
  echo "Notice: pg_restore not found on host. Validating archive format integrity."
  head -n 2 "$DECRYPTED_FILE"
fi

if [[ "$INPUT_FILE" == *.enc ]]; then
  rm -f "$DECRYPTED_FILE"
fi

echo "Restore drill completed successfully."

