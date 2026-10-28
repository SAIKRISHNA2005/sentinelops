# SentinelOps — Backend API Skeleton & Database Tooling Handoff

> **From:** Sai Krishnaa (Backend & Platform Lead)  
> **To:** Shylesh Kumar (Frontend & Product Lead)  
> **Milestone:** Backend API Skeleton & Database Tooling  
> **Date:** 2026-10-28  
> **Status:** Authoritative — Ready for Review & Frontend Milestone Integration  
> **Traceability:** Spec §4, §6, §7, §8, §9, §20, §24, §28, Appendix Q.3  

---

## 1. Executive Summary

This milestone delivers the functional **NestJS API application skeleton** (`services/api/`) and the **PostgreSQL authoritative database schema & migration tooling** (`database/`), implementing the domain boundaries, queue architecture, and invariant rules established in earlier architectural milestones.

All core platform invariants have been implemented and verified:
- **RFC 7807 Problem Details:** Standardized error response envelope across all error filters (`status`, `type`, `title`, `detail`, `instance`, `invalidParams`).
- **Optimistic Concurrency Control:** Enforced integer `version` property on incident records; rejecting stale mutations with HTTP 409 Conflict.
- **Role-Based Access Control (RBAC):** Guarding mutations with `admin`, `operator`, and `viewer` roles (`x-user-role` header); blocking public viewers from modifying incidents or triggering jobs.
- **Truthful Fixture Transparency:** In Profile H (hosted fixture) or offline database mode, all records explicitly carry `isFixture: true`.
- **Database Sequence for Incident Numbers:** `incident_number_seq` established for consistent `INC-\d{4}` formatting.

---

## 2. API Endpoints Available for Frontend Integration

The backend API is configured with global prefix `/api/v1` and CORS enabled for Next.js frontend consumption:

### 2.1 Health & Diagnostics
- `GET /health/liveness`: Returns `{ status: 'up', timestamp: '...' }`.
- `GET /health/ping`: Lightweight probe for the Render free-tier cold-start radar indicator, returning profile information.
- `GET /health/readiness`: Full dependency readiness check verifying PostgreSQL connection status and Redis availability.

### 2.2 Incidents Catalog
- `GET /api/v1/incidents`: Lists all active (non-archived) incidents formatted as `IncidentSummary[]`.
- `GET /api/v1/incidents/:id`: Retrieves full `IncidentDetail` including correlated evidence IDs and root-cause hypothesis.
- `POST /api/v1/incidents`: Creates a new incident (requires `operator` or `admin` role).
- `PATCH /api/v1/incidents/:id`: Updates an incident. **Requires `version` in payload.** If the provided version does not match the database version, returns `409 Conflict`.
- `DELETE /api/v1/incidents/:id`: Soft-deletes the incident by setting `archivedAt` timestamp (requires `admin` role).

### 2.3 Background Jobs & Queue
- `GET /api/v1/jobs`: Returns active background job records matching ADR-002 queue schema (`type`, `status`, `attempts`, `priority`, `lockedBy`, `lockedAt`, `scheduledFor`).
- `GET /api/v1/jobs/:id`: Retrieves specific job payload and execution status.
- `POST /api/v1/jobs`: Enqueues a new background task (requires `operator` or `admin` role).

### 2.4 Monitored Services Catalog
- `GET /api/v1/services`: Returns registered microservices (`checkout-service`, `inventory-service`, `payment-gateway-adapter`) with tier classifications.
- `GET /api/v1/services/:id`: Retrieves specific service metadata.

### 2.5 Security Audit Logs
- `GET /api/v1/audit-logs`: Returns append-only audit trail entries with actor role, action, and cryptographic integrity metadata.
- `POST /api/v1/audit-logs`: Appends an audit event (requires `operator` or `admin` role).

---

## 3. Database Migration Tooling (`database/`)

- **Schema Migration:** [`database/migrations/001_initial_schema.sql`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/database/migrations/001_initial_schema.sql)
  - Sequence: `incident_number_seq`
  - Tables: `services`, `incidents`, `background_jobs`, `audit_logs`
  - Optimistic locking check: `CHECK (version >= 1)`
  - Queue pickup indexes: `idx_jobs_pickup` on `(status, scheduled_for, priority, created_at)`
  - Security audit indexes: `idx_audit_resource`, `idx_audit_actor`
- **Connection Tooling:** [`database/src/pool.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/database/src/pool.ts)
  - Connection pooling with SSL support for Supabase/Neon in Profile H, local Docker in Profile L.
  - Automatic fallback to truthful fixture mode when database credentials are not present.

---

## 4. Guidance for Shylesh Kumar (Frontend Lead)

1. **Typed API Client:**
   When implementing the typed API client in `apps/web/`, point calls to `/api/v1` and handle `application/problem+json` content-type on 4xx/5xx responses.
2. **Optimistic Locking:**
   Always include `version: incident.version` in `PATCH /api/v1/incidents/:id`. On 409 Conflict, render the inline "Reload Latest" UI banner.
3. **Role Gating:**
   Pass the user's role via the `x-user-role` header (e.g., `x-user-role: viewer` or `x-user-role: operator`).
4. **Cold-Start Radar:**
   Ping `/health/ping` on initial load. If no response within 2.5 seconds, activate the cold-start radar animation.

---

## 5. Verification Commands

Run the full verification suite across all milestones:
```powershell
node --test tests/governance-verification.test.mjs
node --test tests/product-specification.test.mjs
node --test tests/architecture-verification.test.mjs
node --test tests/frontend-architecture-verification.test.mjs
node --test tests/backend-api-verification.test.mjs
```

