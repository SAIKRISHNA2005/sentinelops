# @sentinelops/worker

> **Service Scope:** PostgreSQL Durable Job Background Worker Process  
> **Lead Owner:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec §5, §10, ADR-002  

---

## Overview

The `@sentinelops/worker` service is an autonomous, out-of-process daemon that polls the PostgreSQL `background_jobs` table using transactional `FOR UPDATE SKIP LOCKED`.

## Binding Architecture Constraints

- **No BullMQ:** Durable queues are strictly backed by PostgreSQL transactions (ADR-002).
- **Simulated Remediation:** Actions are locked to `REMEDIATION_EXECUTION_MODE=simulate`. Live cloud mutation is strictly disabled.
- **Graceful Shutdown:** Handles `SIGTERM` and `SIGINT` to safely complete in-flight transactions before terminating.

## Development

```powershell
# Run worker
pnpm --filter @sentinelops/worker start
```

