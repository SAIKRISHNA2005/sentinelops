# @sentinelops/api

> **Service Scope:** NestJS Backend API & LangGraph Investigation Engine  
> **Lead Owner:** Sai Krishnaa (Backend & Platform Lead)  
> **Port:** 3001 (binds strictly to 127.0.0.1)  
> **Traceability:** Spec §5, §17, Appendix E.1  

---

## Overview

The `@sentinelops/api` service exposes RESTful endpoints under `/api/v1` for incident management, health probing, telemetry querying, and remediation approval gating.

## Endpoints

- `GET /api/v1/health`: Liveness probe.
- `GET /api/v1/health/ready`: Readiness probe (checks PostgreSQL and Redis connectivity).
- `GET /api/v1/incidents`: Retrieves active and archived incidents with RFC 7807 error formatting.
- `PATCH /api/v1/incidents/:id`: Updates incident state with optimistic concurrency control (`version` checks).

## Development

```powershell
# Run with native Node.js 24 type stripping
pnpm --filter @sentinelops/api start

# Run in watch mode
pnpm --filter @sentinelops/api start:dev
```

