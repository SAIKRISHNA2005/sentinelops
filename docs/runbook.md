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


## 4. Durable Background Jobs & Worker Lease Recovery

### 4.1 Inspecting Active and Queued Jobs
```powershell
# Query jobs via REST API
curl -H "x-user-role: operator" http://127.0.0.1:3001/api/v1/jobs

# Filter by running status
curl -H "x-user-role: operator" "http://127.0.0.1:3001/api/v1/jobs?status=claimed"
```

### 4.2 Handling Stuck Jobs & Worker Crashes
If a worker container crashes mid-execution:
1. Active worker processes automatically detect expired leases (`lease_expires_at <= NOW()`) during regular poll cycles and on startup.
2. The crashed job is safely reclaimed, reset to `status = 'queued'`, and re-evaluated up to `JOB_MAX_ATTEMPTS` (3).
3. Check the job timeline for `job.lease_recovered` events:
```powershell
curl http://127.0.0.1:3001/api/v1/jobs/<JOB_ID>/events
```

### 4.3 Manual Cancellation of a Stuck Run
If an operator needs to terminate a stuck or misconfigured run:
```powershell
curl -X POST -H "Content-Type: application/json" -H "x-user-role: operator" \
  -d '{"reason": "Manual operator intervention due to cluster maintenance"}' \
  http://127.0.0.1:3001/api/v1/jobs/<JOB_ID>/cancel
```
