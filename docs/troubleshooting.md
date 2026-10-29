# SentinelOps — Troubleshooting Guide

> **Traceability:** Spec §18, Phase 03  
> **Status:** Authoritative  

---

## 1. Windows WSL2 & Docker Desktop Memory Sizing

- **Issue:** Docker Desktop crashes or hangs during `docker compose up`.
- **Cause:** Default WSL2 memory limit may starve Windows host of RAM.
- **Resolution:** Create or edit `%USERPROFILE%\.wslconfig`:
  ```ini
  [wsl2]
  memory=6GB
  processors=4
  swap=2GB
  ```
  Restart WSL2 via `wsl --shutdown` in PowerShell.

## 2. Port Binding Conflicts

- **Issue:** `bind: address already in use` on port 3000, 3001, 5432, or 6379.
- **Resolution:** SentinelOps binds strictly to `127.0.0.1`. If a local PostgreSQL or Redis daemon is already running on the host:
  ```powershell
  # Find PID occupying port 5432 or 6379
  Get-NetTCPConnection -LocalPort 5432 | Select-Object OwningProcess
  ```
  Stop the local service before running Profile L Compose.

## 3. Database Connection Timeouts

- **Issue:** API reports `ConnectionRefused` on bootstrap.
- **Resolution:** Ensure `docker-compose.yml` has `postgres` healthy before the API starts. The API uses a bounded retry pool (`database/src/pool.ts`) that reconnects with exponential backoff.

