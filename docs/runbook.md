# SentinelOps — Operational Runbook

> **Traceability:** Spec §18, Appendix E.1, Phase 03  
> **Status:** Authoritative  

---

## 1. Starting the Platform (Profile L Local)

```powershell
# Boot all services in background
docker compose up -d

# Verify service health status
docker compose ps
```

All 8 containers should report `healthy` or `running`:
- `sentinelops-postgres` (Port 5432)
- `sentinelops-redis` (Port 6379)
- `sentinelops-api` (Port 3001)
- `sentinelops-worker` (Background)
- `sentinelops-web` (Port 3000)
- `sentinelops-checkout` (Port 3002)
- `sentinelops-inventory` (Port 3003)
- `sentinelops-notifications` (Port 3004)

## 2. Health Probes

```powershell
# API Liveness
curl http://127.0.0.1:3001/api/v1/health

# API Readiness
curl http://127.0.0.1:3001/api/v1/health/ready
```

## 3. Stopping the Platform

```powershell
# Clean graceful shutdown (preserves volumes)
docker compose stop

# Tear down containers (keeps volumes)
docker compose down
```

