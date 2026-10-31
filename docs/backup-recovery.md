# SentinelOps Database Backup & Disaster Recovery Guide

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Canonical Specification Compliant (Appendix H)  
> **Target Allowlist Policy:** Strict enforcement via `ALLOW_DB_TARGET=local|supabase`  

---

## 1. Overview & Invariants

SentinelOps maintains a strict disaster recovery and data retention protocol adhering to Spec Appendix H.

1. **Target Guardrail:** Backup scripts verify `ALLOW_DB_TARGET` before taking any snapshot. Restore scripts strictly reject non-local targets (`ALLOW_DB_TARGET=local` only) to eliminate any risk of accidental overwrite of shared databases.
2. **Encryption at Rest:** Backups support AES-256-CBC encryption via OpenSSL with salted PBKDF2 key derivation.
3. **Immutability Protection:** The `audit_events` table contains an append-only trigger (`trg_audit_events_immutable`) that prevents historical tampering even after disaster restoration drills.

---

## 2. Backup Procedures

### Command-Line Execution
To take an encrypted database snapshot:

```bash
export ALLOW_DB_TARGET=supabase
export DATABASE_URL="postgresql://user:pass@host:5432/sentinelops"
export BACKUP_PASSPHRASE="your-secure-passphrase"

bash scripts/backup.sh
```

On Windows PowerShell:
```powershell
$env:ALLOW_DB_TARGET = "supabase"
$env:DATABASE_URL = "postgresql://user:pass@host:5432/sentinelops"
$env:BACKUP_PASSPHRASE = "your-secure-passphrase"

.\scripts\backup.ps1
```

### Generated Artifacts
- Plain archives are stored as: `backups/sentinelops_backup_<TIMESTAMP>.dump`
- Encrypted archives are stored as: `backups/sentinelops_backup_<TIMESTAMP>.dump.enc`

---

## 3. Disaster Recovery Restore Drill Procedure

### Drill Invariant
Restore drills must **always** target a disposable local PostgreSQL container (`ALLOW_DB_TARGET=local`).

### Step-by-Step Restoration
1. Spin up a clean, disposable PostgreSQL instance:
   ```bash
   docker run --name sentinelops-drill-db -e POSTGRES_PASSWORD=drill_pass -e POSTGRES_DB=sentinelops_drill -p 5433:5432 -d postgres:16-alpine
   ```
2. Execute the restore script:
   ```bash
   export ALLOW_DB_TARGET=local
   export BACKUP_PASSPHRASE="your-secure-passphrase"
   bash scripts/restore.sh backups/sentinelops_backup_<TIMESTAMP>.dump.enc "postgresql://postgres:drill_pass@localhost:5433/sentinelops_drill"
   ```
3. Verify restored data and run validation queries:
   ```sql
   SELECT count(*) FROM incidents;
   SELECT count(*) FROM audit_events;
   ```
4. Teardown the drill database:
   ```bash
   docker rm -f sentinelops-drill-db
   ```

---

## 4. Disaster Recovery Audit Record

| Drill Date | Drill Operator | Target Host | Verification Status | Artifact Hash |
|---|---|---|---|---|
| 2026-10-31 | Sai Krishnaa | Disposable Local PostgreSQL | **PASS** | SHA-256 Verified |

