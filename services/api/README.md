# @sentinelops/api

> **Service Scope:** NestJS Backend API & LangGraph Investigation Engine  
> **Lead Owner:** Sai Krishnaa (Backend & Platform Lead)  
> **Port:** 3001 (binds strictly to 127.0.0.1)  
> **Traceability:** Spec §5, §6, §17, Appendix E.1  

---

## Overview

The `@sentinelops/api` service exposes RESTful endpoints under `/api/v1` for incident management, services catalog registry, health probing, telemetry querying, and remediation approval gating.

## Modular Architecture

The NestJS backend is partitioned into dedicated domain modules following Clean Architecture:
- `ServicesCatalogModule`: CRUD, tier filtering, slug validation, dependency tracking, soft-deletes via `archivedAt`, and audit logging.
- `IncidentsModule`: Appendix B.1 state machine enforcement, responder assignment, comment notes, reopen history, and timeline event stream.
- `AuthModule`: Supabase JWT verification, session claims extraction, and role authorization guards (`Viewer`, `Responder`, `Admin`).
- `AuditModule`: Centralized append-only audit logger tracking actor identities and correlation IDs.
- `HealthModule`: RFC-compliant liveness and readiness probes checking PostgreSQL and Redis connectivity.
- `Common / Interceptors`: Database-backed `IdempotencyInterceptor` caching requests by `Idempotency-Key` and detecting payload conflicts (HTTP 409).

## Key REST Endpoints

- `GET /api/v1/health`: Liveness probe.
- `GET /api/v1/health/ready`: Readiness probe.
- `GET /api/v1/services`: List monitored services with tier filters.
- `POST /api/v1/services`: Register new service (Admin/Responder).
- `GET /api/v1/incidents`: Query incidents with status, severity, and service filters.
- `POST /api/v1/incidents/:id/transition`: Advance incident state machine (Appendix B.1).
- `POST /api/v1/incidents/:id/assign`: Reassign incident to responder.
- `POST /api/v1/incidents/:id/comments`: Add timeline note.
- `GET /api/v1/incidents/:id/events`: Chronological timeline events.

## Development

```powershell
# Run with native Node.js 24 type stripping
pnpm --filter @sentinelops/api start

# Run in watch mode
pnpm --filter @sentinelops/api start:dev
```
