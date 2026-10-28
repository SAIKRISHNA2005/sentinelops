# SentinelOps — Architecture & Service Boundaries Handoff

> **From:** Sai Krishnaa (Backend & Platform Lead)  
> **To:** Shylesh Kumar (Frontend & Product Lead)  
> **Milestone:** Architecture & Service Boundaries  
> **Date:** 2026-10-28  
> **Status:** Authoritative — Ready for Review & Frontend Architecture Integration  
> **Traceability:** Spec §4, §7, §8, §9, §10, §28, Appendix Q.3  

---

## 1. Executive Summary

This milestone establishes the foundational backend architecture, domain service boundaries, and architectural decision records (ADRs) for SentinelOps, alongside expanded typed contracts and fixtures in `@sentinelops/contracts` for jobs, telemetry, and audit logs.

Strict adherence to the repository team contract and architecture invariants has been maintained:
- **Postgres is Truth, Redis is Cache:** Enforced by ADR-001 and ADR-003.
- **PostgreSQL Durable Queue (Zero BullMQ):** Enforced by ADR-002.
- **Bounded LangGraph Reasoning (No Prompt-to-SQL / Prompt-to-Shell):** Enforced by ADR-004.
- **Triple Execution Profiles (H / L / E):** Enforced by ADR-005.
- **Simulated-Only Remediation:** Enforced by ADR-006 (`REMEDIATION_EXECUTION_MODE=simulate`).

---

## 2. Deliverables Summary

### 2.1 Backend Architecture Blueprint
- **Document:** [`docs/architecture/backend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/backend-architecture.md)
- **Key Modules Defined:**
  - `AppModule`: Root bootstrap and configuration loading.
  - `AuthModule`: Bearer token / synthetic session verification, RBAC guard (`admin`, `operator`, `viewer`).
  - `IncidentsModule`: Incident lifecycle, optimistic concurrency control (`version`), soft deletes (`archived_at`).
  - `ServicesModule`: Monitored service catalog (`checkout-service`, `inventory-service`) and health status.
  - `JobsModule`: PostgreSQL durable transactional job queue (`FOR UPDATE SKIP LOCKED`).
  - `TelemetryModule`: OTel / Loki / Prometheus ingestion and synthetic metric/log playback.
  - `InvestigationModule`: Bounded LangGraph engine and deterministic rule fallback for incident triage.
  - `RemediationModule`: Simulated remediation plan generation, diff previews, and dry-run execution logs.
  - `AuditModule`: Append-only cryptographic audit logging for all security-sensitive actions.

### 2.2 Architectural Decision Records (ADRs)
1. [`ADR-001-postgres-authoritative-store.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-001-postgres-authoritative-store.md): Single source of truth in PostgreSQL.
2. [`ADR-002-postgres-durable-job-queue.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-002-postgres-durable-job-queue.md): PostgreSQL durable transactional queue with `FOR UPDATE SKIP LOCKED` (no BullMQ).
3. [`ADR-003-redis-ephemeral-cache-and-rate-limiting.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-003-redis-ephemeral-cache-and-rate-limiting.md): Redis caching and sliding-window rate limiting with DB fallback.
4. [`ADR-004-bounded-langgraph-investigation-engine.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-004-bounded-langgraph-investigation-engine.md): Parameterized, bounded AI investigation engine with deterministic rules fallback.
5. [`ADR-005-execution-profiles-h-l-e.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-005-execution-profiles-h-l-e.md): Strict triple execution profiles (Profile H Hosted, Profile L Local, Profile E EC2).
6. [`ADR-006-simulated-only-remediation-engine.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-006-simulated-only-remediation-engine.md): Simulated-only remediation locked to dry-run sandbox execution.

---

## 3. Shared Contracts & Fixtures Updates

The shared package `@sentinelops/contracts` has been updated with full TypeScript types and test fixtures:

### 3.1 New Contract Definitions
- **`packages/contracts/src/jobs.ts`**:
  - `JobType`: `'investigation' | 'telemetry_digest' | 'remediation_simulation' | 'report_generation'`
  - `JobStatus`: `'queued' | 'claimed' | 'completed' | 'failed' | 'cancelled'`
  - `JobRecord`: Authoritative job row model matching PostgreSQL table schema.
  - `EnqueueJobDto`, `ClaimJobDto`, `CompleteJobDto`, `FailJobDto`.
- **`packages/contracts/src/telemetry.ts`**:
  - `TelemetryEventType`: `'alert' | 'deployment' | 'metric_anomaly' | 'log_error' | 'trace_span'`
  - `TelemetrySource`: `'otel_collector' | 'prometheus' | 'loki' | 'synthetic_generator'`
  - `TelemetryEvent`, `SourceMappingCandidate`, `MetricSeries`.
- **`packages/contracts/src/audit.ts`**:
  - `AuditAction`: `'remediation.approve' | 'remediation.simulate' | 'remediation.reject' | 'incident.create' | 'incident.update' | 'incident.resolve' | 'job.enqueue' | 'job.cancel'`
  - `UserRole`: `'admin' | 'operator' | 'viewer'`
  - `AuditEvent`, `CreateAuditEventDto`.

### 3.2 New Fixtures (Appendix Q.3 Compliant)
- [`packages/contracts/fixtures/job-investigation.fixture.json`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/fixtures/job-investigation.fixture.json):
  - Job UUID: `e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c`
  - Target Incident: `a8098c1a-f86e-41da-ad1a-00112444be1e` (`INC-0001`)
  - Target Service: `checkout-service`
  - Truthful fixture flag: `isFixture: true`
- [`packages/contracts/fixtures/audit-log-remediation.fixture.json`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/fixtures/audit-log-remediation.fixture.json):
  - Audit Event UUID: `f8c0d2e3-4a5b-4d6f-9c7b-8e9f0a1b2c3d`
  - Action: `remediation.approve`
  - Actor Role: `operator`
  - Truthful fixture flag: `isFixture: true`

---

## 4. Guidance for Shylesh Kumar (Frontend Lead)

When implementing the Next.js Frontend Architecture and Component Map:

1. **Contract Consumption:**
   Import contracts directly from `@sentinelops/contracts`:
   ```typescript
   import type {
     IncidentDetail,
     JobRecord,
     AuditEvent,
     TelemetryEvent,
   } from '@sentinelops/contracts';
   ```
2. **Optimistic Locking UI Handling:**
   When editing an incident, the client must submit the current `version` integer. If the server returns HTTP 409 Conflict (RFC 7807), prompt the user with a conflict banner offering a "Reload Latest" action.
3. **Viewer Boundary Protection:**
   In public viewer mode (`role: 'viewer'`), the UI must:
   - Render the "Simulate Remediation" and "Approve Remediation" buttons as visually disabled with a tooltip: `"Restricted to Operator/Admin in Live Demo"`.
   - Never show editable inputs for incidents or jobs.
4. **Honest Fixture Display:**
   Whenever `isFixture === true`, render the subtle visual badge `[SYNTHETIC SCENARIO]` per the design system tokens.
5. **Cold-Start Handling:**
   Follow the pulse radar indicator specification when connecting to the Render API in Profile H.

---

## 5. Verification Commands

Run the full verification suite across governance, product specification, and architecture:
```powershell
node --test tests/governance-verification.test.mjs
node --test tests/product-specification.test.mjs
node --test tests/architecture-verification.test.mjs
```

