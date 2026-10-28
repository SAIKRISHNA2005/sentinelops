# SentinelOps — Frontend UX Architecture & Component Hierarchy Handoff

> **From:** Shylesh Kumar (Frontend & Product Lead)  
> **To:** Sai Krishnaa (Backend & Platform Lead)  
> **Milestone:** Frontend UX Architecture & Component Hierarchy  
> **Date:** 2026-10-28  
> **Status:** Authoritative — Ready for Review & Backend Milestone Integration  
> **Traceability:** Spec §4, §8, §10, §24, §25, §31, Appendix Q.3  

---

## 1. Executive Summary

This milestone establishes the Next.js 15+ App Router UX Architecture, component hierarchy, design system tokens, and typed contract integration for the SentinelOps operations console, directly consuming the backend architecture and contracts delivered by Sai Krishnaa.

Strict adherence to teammate boundaries and invariant specifications has been maintained:
- **Zero Temporary Mocks:** Because Sai Krishnaa's backend architecture and contracts PR has been merged into `main`, the frontend architecture integrates directly with `@sentinelops/contracts` without requiring temporary mocks.
- **Truthful Fixture Transparency:** Prominent visual badge `[SYNTHETIC SCENARIO]` is formally specified whenever `isFixture: true`.
- **Render Cold-Start Resilience:** Built-in radar pulsing indicator and polling loop to handle Render.com free-tier 50-second wake-ups in Profile H.
- **Role-Based UI Gating:** Public viewers are restricted to read-only views with disabled remediation simulation and approval controls.
- **WCAG 2.1 AA Compliance:** Full color contrast standards (> 4.5:1 text, > 3:1 UI components), tabular numerals, and high-visibility focus management.

---

## 2. Deliverables Summary

### 2.1 Next.js UX Architecture & Component Map
- **Document:** [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md)
- **App Router Directory Structure (`apps/web/app/`):**
  - `(console)/incidents/page.tsx`: Screen 1 (Command Center & Incident Grid)
  - `(console)/incidents/[id]/page.tsx`: Screen 2 (Incident Detail & Root-Cause Matrix)
  - `(console)/incidents/[id]/telemetry/page.tsx`: Screen 3 (Multi-Modal Telemetry Correlator)
  - `(console)/incidents/[id]/investigation/page.tsx`: Screen 4 (LangGraph Reasoning Visualizer)
  - `(console)/incidents/[id]/remediation/page.tsx`: Screen 5 (Simulated Remediation & Diff Studio)
  - `(console)/services/page.tsx`: Screen 6 (Service Topology & Blast Radius)
  - `(console)/jobs/page.tsx`: Screen 7 (Background Job Queue Live Inspector)
  - `(console)/audit/page.tsx`: Screen 8 (Append-Only Security Audit Trail Ledger)
  - `components/scenarios/ScenarioSelectorModal.tsx`: Screen 9 (Scenario Switcher & Synthetic Injector)
  - `components/system/ColdStartRadar.tsx`: Screen 10 (System Health, Profile & Render Wake State)

### 2.2 Server vs. Client Component Boundaries
- **Server Components (RSC):** Layout frames, initial page data fetches, static incident cards, and metadata badges.
- **Client Components (`'use client'`):** Interactive filter bars, time-series charts, LangGraph DAG viewer, virtual terminal streaming, and approval modals.

### 2.3 Contract Integration & Invariant Enforcement
The frontend directly imports and validates models from `@sentinelops/contracts`:
- `IncidentDetail`, `IncidentSummary`, `UpdateIncidentDto` (optimistic version tracking)
- `JobRecord`, `EnqueueJobDto` (durable queue inspection)
- `TelemetryEvent`, `SourceMappingCandidate`, `MetricSeries` (multi-modal correlation)
- `AuditEvent`, `CreateAuditEventDto` (audit trail verification)
- `ApiErrorResponse` (RFC 7807 problem details error handling)

### 2.4 Acceptance Ledger Mapping
- Updated [`docs/acceptance-matrix.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/acceptance-matrix.md) with `REQ-FE-001` through `REQ-FE-012`.

---

## 3. Review Guidance for Sai Krishnaa (Backend Lead)

When reviewing the frontend architecture:
1. **API Endpoints Alignment:** Ensure that the API routes expected by Next.js (`/api/v1/incidents`, `/api/v1/jobs`, `/api/v1/telemetry`, `/api/v1/audit-logs`) align with the NestJS controllers defined in `docs/architecture/backend-architecture.md`.
2. **Error Format (RFC 7807):** Verify that the frontend error boundary correctly intercepts NestJS `ConflictException` (409) with the payload schema `{ type, title, status, detail, instance }`.
3. **Lease Display in Job Inspector:** Confirm that the job table columns (`lockedBy`, `lockedAt`, `attempts`, `priority`) accurately reflect the PostgreSQL `background_jobs` table columns established in `ADR-002`.

---

## 4. Verification Commands

Run the full verification suite across all repository milestones:
```powershell
node --test tests/governance-verification.test.mjs
node --test tests/product-specification.test.mjs
node --test tests/architecture-verification.test.mjs
node --test tests/frontend-architecture-verification.test.mjs
```

