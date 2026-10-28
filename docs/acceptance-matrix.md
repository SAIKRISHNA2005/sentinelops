# SentinelOps — Master Acceptance & Verification Matrix

> **Document Status:** Authoritative Proof & Verification Ledger  
> **Traceability:** Spec §4.3, §24, §25, §31, Appendix O  
> **Last Updated:** 2026-10-28  
> **Integrator:** Designated Teammate Integrator (Sai Krishnaa / Shylesh Kumar)  

---

## 1. Classification & Evidence Standards

Every platform requirement across SentinelOps is tracked in this matrix and classified using truthful statuses:
- **`PASS — automated`**: Verified by automated test runner with recorded terminal output.
- **`PASS — manual`**: Verified and signed off by the human engineer with verifiable steps.
- **`PENDING RUNTIME`**: Static definitions/contracts passed; live application execution scheduled for subsequent runtime milestones.
- **`BLOCKED`**: Execution blocked by missing upstream dependency or external credential.
- **`NOT RUN`**: Not yet executed (e.g., optional modules or future milestone capabilities).

---

## 2. Foundation Milestone: Acceptance Ledger

| Req ID | Requirement Description | Spec Clause | Owner | Implementation Artifact | Verification Command / Check | Status | Evidence Ref |
|---|---|---|---|---|---|---|---|
| **REQ-FND-001** | Repository Setup & Core `.gitignore` Hygiene | Spec §24.2 | Sai Krishnaa | [`.gitignore`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/.gitignore) | `node --test tests/governance-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-001 / PR #1 |
| **REQ-FND-002** | Master Environment Template (Zero Secrets) | Spec §24.2 | Sai Krishnaa | [`.env.example`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/.env.example) | `node --test tests/governance-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-001 / PR #1 |
| **REQ-FND-003** | Security Policy & Leak Runbook | Spec §15, §24.16 | Sai Krishnaa | [`docs/governance/secret-management-policy.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/governance/secret-management-policy.md) | Policy inspection & vault setup (`SentinelOps-Vault`) | **PASS — manual** | PR #1 |
| **REQ-FND-004** | Two-Member Team Agreement & Scope Non-Interference | Spec §1–§5, App. O | Sai Krishnaa | [`docs/governance/team-agreement.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/governance/team-agreement.md) | Reciprocal signature & contract agreement | **PASS — manual** | PR #1 |
| **REQ-FND-005** | Repository Governance & Conventional Commits | Spec §17, §19 | Sai Krishnaa | [`docs/governance/repository-governance.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/governance/repository-governance.md) | Enforced named suffixes (`/sai`, `/shylesh`) | **PASS — manual** | PR #1 |
| **REQ-FND-006** | Cloud Eligibility & $0 Spending Ceiling Audit | Spec §4, §20 | Sai Krishnaa | [`docs/governance/cloud-eligibility-and-cost-policy.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/governance/cloud-eligibility-and-cost-policy.md) | Official 2026 free-tier documentation audit | **PASS — manual** | PR #1 |
| **REQ-FND-007** | Shared TypeScript Contracts Package | Spec §8, §9 | Sai Krishnaa | [`packages/contracts/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts) | `node --test tests/governance-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-001 / PR #1 |
| **REQ-FND-008** | Appendix Q.3 Invariants & Incident Fixtures | Spec App. Q.3 | Sai Krishnaa | [`packages/contracts/fixtures/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/fixtures) | `node --test tests/governance-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-001 / PR #1 |
| **REQ-FND-009** | Product User Journey & 6-Stage Lifecycle | Spec §1, §6, §10 | Shylesh Kumar | [`docs/product/product-journey.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/product-journey.md) | `node --test tests/product-specification.test.mjs` (Suite 1) | **PASS — automated** | EV-002 / PR #2 |
| **REQ-FND-010** | Operations Console 10-Screen Storyboard | Spec §10 | Shylesh Kumar | [`docs/product/demo-storyboard.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/demo-storyboard.md) | `node --test tests/product-specification.test.mjs` (Suite 1, 4) | **PASS — automated** | EV-002 / PR #2 |
| **REQ-FND-011** | Master Evidence Inventory & Video Scripts | Spec §24, §25 | Shylesh Kumar | [`docs/product/evidence-inventory.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/evidence-inventory.md) | EV-001 to EV-011 mapping & Video A/B scripts | **PASS — manual** | EV-002 / PR #2 |
| **REQ-FND-012** | Frontend Acceptance Checklist | Spec §10, §25.3, §31 | Shylesh Kumar | [`docs/product/acceptance-checklist.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/acceptance-checklist.md) | E2E Journeys A–J and viewport bounds | **PASS — manual** | EV-002 / PR #2 |
| **REQ-FND-013** | WCAG 2.1 AA Static Token Verification | WCAG 2.1 AA | Shylesh Kumar | [`docs/product/demo-storyboard.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/demo-storyboard.md) | `node --test tests/product-specification.test.mjs` (Suite 4) | **PASS — automated** | EV-002 / PR #2 |
| **REQ-FND-014** | WCAG 2.1 AA Live Browser Audit | WCAG 2.1 AA | Shylesh Kumar | `apps/web/` (Playwright + axe) | Scheduled for execution upon Next.js app build | **PENDING RUNTIME** | Future Work |
| **REQ-FND-015** | Live Next.js Contract Fetch Integration | Spec §8, §10 | Shylesh Kumar | `apps/web/` | Scheduled for execution upon Next.js app build | **PENDING RUNTIME** | Future Work |
| **REQ-FND-016** | Render Free Cold-Start Loader Spec | Spec §10 | Shylesh Kumar | [`docs/product/product-journey.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/product-journey.md) | Radar pulse state and polling fallback spec | **PASS — manual** | PR #2 |
| **REQ-FND-017** | Simulated-Only Remediation Guardrail | Spec §10, §24 | Both | [`docs/governance/team-agreement.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/governance/team-agreement.md) | Locked `REMEDIATION_EXECUTION_MODE=simulate` | **PASS — manual** | PR #1, PR #2 |
| **REQ-FND-018** | Public Viewer Read-Only Security Boundary | Spec §24.2, §25.3 | Both | [`docs/product/product-journey.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/product-journey.md) | Viewer authorization restriction spec | **PASS — manual** | PR #1, PR #2 |
| **REQ-FND-019** | Zero Cloud Purchases / $0 Budget Verification | Spec §20 | Both | [`docs/governance/cloud-eligibility-and-cost-policy.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/governance/cloud-eligibility-and-cost-policy.md) | Verified $0 cloud spending ceiling | **PASS — manual** | PR #1, PR #2 |
| **REQ-FND-020** | Reciprocal Peer Review & PR Integration Gate | Spec §4.3 | Both | [`docs/team/governance-and-contracts-handoff.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/team/governance-and-contracts-handoff.md) | PR #1 and PR #2 reviewed and merged into `main` | **PASS — manual** | PR #1, PR #2 |

---

## 3. Architecture & Service Boundaries Milestone: Acceptance Ledger

| Req ID | Requirement Description | Spec Clause | Owner | Implementation Artifact | Verification Command / Check | Status | Evidence Ref |
|---|---|---|---|---|---|---|---|
| **REQ-ARC-001** | NestJS Domain Module Boundaries & Separation | Spec §7, §8 | Sai Krishnaa | [`docs/architecture/backend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/backend-architecture.md) | `node --test tests/architecture-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-002** | System Topology & Architectural Data Flow Specification | Spec §4, §7 | Sai Krishnaa | [`docs/architecture/backend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/backend-architecture.md) | Architecture topology audit in verification suite | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-003** | Controller-Service-Repository Pattern & RFC 7807 Error Envelope | Spec §8.4, §9 | Sai Krishnaa | [`docs/architecture/backend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/backend-architecture.md) | Layering and error model validation in verification suite | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-004** | ADR-001: PostgreSQL Authoritative Store Invariant | Spec §7, §28 | Sai Krishnaa | [`docs/adr/ADR-001-postgres-authoritative-store.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-001-postgres-authoritative-store.md) | `node --test tests/architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-005** | ADR-002: PostgreSQL Durable Job Queue (`SKIP LOCKED`, Zero BullMQ) | Spec §7, §28 | Sai Krishnaa | [`docs/adr/ADR-002-postgres-durable-job-queue.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-002-postgres-durable-job-queue.md) | `node --test tests/architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-006** | ADR-003: Redis Ephemeral Cache & Sliding-Window Rate Limiting | Spec §7, §28 | Sai Krishnaa | [`docs/adr/ADR-003-redis-ephemeral-cache-and-rate-limiting.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-003-redis-ephemeral-cache-and-rate-limiting.md) | `node --test tests/architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-007** | ADR-004: Bounded LangGraph Investigation Engine Guardrails | Spec §7, §28 | Sai Krishnaa | [`docs/adr/ADR-004-bounded-langgraph-investigation-engine.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-004-bounded-langgraph-investigation-engine.md) | `node --test tests/architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-008** | ADR-005: Triple Execution Profiles (Profile H Hosted, Profile L Local, Profile E EC2) | Spec §4, §24 | Sai Krishnaa | [`docs/adr/ADR-005-execution-profiles-h-l-e.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-005-execution-profiles-h-l-e.md) | `node --test tests/architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-009** | ADR-006: Simulated-Only Remediation Engine & Dry-Run Guardrails | Spec §10, §28 | Sai Krishnaa | [`docs/adr/ADR-006-simulated-only-remediation-engine.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-006-simulated-only-remediation-engine.md) | `node --test tests/architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-010** | Shared Job, Telemetry, and Audit Contracts | Spec §8, §9 | Sai Krishnaa | [`packages/contracts/src/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/src) | `node --test tests/architecture-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-011** | Appendix Q.3 Invariant Fixtures for Jobs & Audit Logs | Spec App. Q.3 | Sai Krishnaa | [`packages/contracts/fixtures/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/fixtures) | `node --test tests/architecture-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-003 / PR #3 |
| **REQ-ARC-012** | Automated Architecture Verification Suite & Zero Secrets Audit | Spec §15, §28 | Sai Krishnaa | [`tests/architecture-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/architecture-verification.test.mjs) | `node --test tests/architecture-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-003 / PR #3 |

---

## 4. Frontend UX Architecture & Component Hierarchy Milestone: Acceptance Ledger

| Req ID | Requirement Description | Spec Clause | Owner | Implementation Artifact | Verification Command / Check | Status | Evidence Ref |
|---|---|---|---|---|---|---|---|
| **REQ-FE-001** | Next.js 15+ App Router UX Architecture & Server-First Routing | Spec §4, §8, §10 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-002** | 10 Operations Console Screens Component Hierarchy & Route Map | Spec §10 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-003** | Server vs. Client Component Boundaries & Hydration Isolation | Spec §8, §10 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-004** | State Management & URL-First Query Parameter Synchronization | Spec §10 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | URL sync & filter parameters verification | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-005** | Direct Typed Contract Consumption from `@sentinelops/contracts` | Spec §8, §9 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-006** | Truthful Fixture Indicator & `[SYNTHETIC SCENARIO]` Badge Spec | Spec §24, App. Q.3 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-007** | Render Cold-Start Radar Pulse Indicator & Exponential Backoff | Spec §10 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-008** | Public Viewer Role Read-Only Enforcement & UI Button Disabling | Spec §24.2, §25.3 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-009** | Optimistic Concurrency 409 Conflict Handling & Reload Prompt | Spec §8.4, App. Q.3 | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-010** | WCAG 2.1 AA Compliant Color Contrast & Design System Tokens | WCAG 2.1 AA | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-011** | Typography, Tabular Numerals & High-Visibility Focus Ring System | WCAG 2.1 AA | Shylesh Kumar | [`docs/architecture/frontend-architecture.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/architecture/frontend-architecture.md) | Token ratio and focus management audit | **PASS — automated** | EV-004 / PR #4 |
| **REQ-FE-012** | Automated Frontend Architecture Verification Suite & Zero Secrets | Spec §15, §24 | Shylesh Kumar | [`tests/frontend-architecture-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/frontend-architecture-verification.test.mjs) | `node --test tests/frontend-architecture-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-004 / PR #4 |

---

## 5. Backend API Skeleton & Database Tooling Milestone: Acceptance Ledger

| Req ID | Requirement Description | Spec Clause | Owner | Implementation Artifact | Verification Command / Check | Status | Evidence Ref |
|---|---|---|---|---|---|---|---|
| **REQ-API-001** | NestJS Modular API Architecture & Server Factory | Spec §7, §8 | Sai Krishnaa | [`services/api/src/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/) | `node --test tests/backend-api-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-002** | RFC 7807 Problem Details Global Exception Filter | Spec §8.4, §9 | Sai Krishnaa | [`services/api/src/common/filters/problem-details-exception.filter.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/common/filters/problem-details-exception.filter.ts) | `node --test tests/backend-api-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-003** | RBAC Role Guard & Public Viewer Security Restriction | Spec §24.2, §25.3 | Sai Krishnaa | [`services/api/src/common/guards/roles.guard.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/common/guards/roles.guard.ts) | `node --test tests/backend-api-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-004** | Health, Ping & Liveness Diagnostic Probes | Spec §4, §20 | Sai Krishnaa | [`services/api/src/health/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/health/) | `node --test tests/backend-api-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-005** | Incidents REST Service & DTO Invariant Validation | Spec §6, §8 | Sai Krishnaa | [`services/api/src/incidents/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/incidents/) | `node --test tests/backend-api-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-006** | Optimistic Concurrency Control (Version Check & 409 Conflict) | Spec §8.4, App. Q.3 | Sai Krishnaa | [`services/api/src/incidents/incidents.service.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/incidents/incidents.service.ts) | `node --test tests/backend-api-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-007** | Soft Delete Invariant & `archived_at` Timestamp Enforcement | Spec §8.1, App. Q.3 | Sai Krishnaa | [`services/api/src/incidents/incidents.repository.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/incidents/incidents.repository.ts) | `node --test tests/backend-api-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-008** | Background Jobs Queue API & Enqueue Validation | Spec §7, ADR-002 | Sai Krishnaa | [`services/api/src/jobs/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/jobs/) | `node --test tests/backend-api-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-009** | Monitored Services Catalog API | Spec §6, §8 | Sai Krishnaa | [`services/api/src/services-catalog/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/services-catalog/) | `node --test tests/backend-api-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-010** | Security Audit Log Ledger API | Spec §28.3, ADR-001 | Sai Krishnaa | [`services/api/src/audit/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/audit/) | `node --test tests/backend-api-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-011** | PostgreSQL Schema Migration & `incident_number_seq` | Spec §7, §8, §28 | Sai Krishnaa | [`database/migrations/001_initial_schema.sql`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/database/migrations/001_initial_schema.sql) | `node --test tests/backend-api-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-005 / Pending PR |
| **REQ-API-012** | Automated Backend API Verification Suite & Zero Secrets Scan | Spec §15, §24 | Sai Krishnaa | [`tests/backend-api-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/backend-api-verification.test.mjs) | `node --test tests/backend-api-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-005 / Pending PR |

---

## 6. Frontend Application Foundation & Design System Milestone: Acceptance Ledger

| Req ID | Requirement Description | Spec Clause | Owner | Implementation Artifact | Verification Command / Check | Status | Evidence Ref |
|---|---|---|---|---|---|---|---|
| **REQ-FE-APP-001** | Next.js 15+ App Router Project Structure & Workspace Configuration | Spec §4, §8, §10 | Shylesh Kumar | [`apps/web/`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-002** | Semantic Console Layout & WCAG 2.1 AA Skip Navigation Link | Spec §10, WCAG 2.1 AA | Shylesh Kumar | [`apps/web/app/layout.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/app/layout.tsx) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-003** | Accessible Dark Console Design Tokens & Contrast Ratios (> 4.5:1) | WCAG 2.1 AA | Shylesh Kumar | [`apps/web/app/globals.css`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/app/globals.css) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-004** | Strongly Typed API Client (`ApiClient`) consuming NestJS Endpoints | Spec §8, §9 | Shylesh Kumar | [`apps/web/lib/api-client.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/lib/api-client.ts) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-005** | RFC 7807 Problem Details Client Error Parsing (`ProblemDetailsClientError`) | Spec §8.4, §9 | Shylesh Kumar | [`apps/web/lib/api-client.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/lib/api-client.ts) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-006** | Optimistic Concurrency 409 Conflict Interception & Reload Handling | Spec §8.4, App. Q.3 | Shylesh Kumar | [`apps/web/app/incidents/[id]/page.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/app/incidents/[id]/page.tsx) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-007** | Role-Based Action Gating (`ActionGateButton`) with Viewer Tooltip | Spec §24.2, §25.3 | Shylesh Kumar | [`apps/web/components/remediation/ActionGateButton.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/remediation/ActionGateButton.tsx) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-008** | Render Free-Tier Cold-Start Radar Pulse Indicator (`ColdStartRadar`) | Spec §10 | Shylesh Kumar | [`apps/web/components/system/ColdStartRadar.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/system/ColdStartRadar.tsx) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-009** | Truthful `[SYNTHETIC SCENARIO]` Fixture Badge (`FixturePill`) | Spec §24, App. Q.3 | Shylesh Kumar | [`apps/web/components/ui/FixturePill.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/ui/FixturePill.tsx) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 4) | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-010** | Real-Time Incident Command Grid View (`app/incidents/page.tsx`) | Spec §10 | Shylesh Kumar | [`apps/web/app/incidents/page.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/app/incidents/page.tsx) | Page inspection & filter integration test | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-011** | Interactive Incident Investigation & Remediation View | Spec §10 | Shylesh Kumar | [`apps/web/app/incidents/[id]/page.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/app/incidents/[id]/page.tsx) | Conflict recovery & gating simulation verification | **PASS — automated** | EV-006 / PR #6 |
| **REQ-FE-APP-012** | Automated Frontend Foundation Verification Suite & Zero Secrets Audit | Spec §15, §24 | Shylesh Kumar | [`tests/frontend-foundation-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/frontend-foundation-verification.test.mjs) | `node --test tests/frontend-foundation-verification.test.mjs` (Suite 6) | **PASS — automated** | EV-006 / PR #6 |

---

## 7. Local Compose Harness & Service Containers Milestone: Acceptance Ledger

| Req ID | Requirement Description | Spec Clause | Owner | Implementation Artifact | Verification Command / Check | Status | Evidence Ref |
|---|---|---|---|---|---|---|---|
| **REQ-CMP-001** | Multi-Stage NestJS API Dockerfile with Non-Root Security Context | Spec §7, §8, §28 | Sai Krishnaa | [`services/api/Dockerfile`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/Dockerfile) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-002** | Multi-Stage PostgreSQL Durable Worker Dockerfile (Non-Root) | Spec §7, §28, ADR-002 | Sai Krishnaa | [`services/worker/Dockerfile`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/worker/Dockerfile) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 1) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-003** | PostgreSQL 16 Alpine Service Container with Migration Mount & Healthcheck | Spec §7, §28, ADR-001 | Sai Krishnaa | [`docker-compose.yml`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docker-compose.yml) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-004** | Redis 7 Alpine Service Container with AOF Persistence & Healthcheck | Spec §7, §28, ADR-003 | Sai Krishnaa | [`docker-compose.yml`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docker-compose.yml) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-005** | Profile L Docker Compose Topology & Isolated Bridge Network (`sentinelops-net`) | Spec §4, §24, ADR-005 | Sai Krishnaa | [`docker-compose.yml`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docker-compose.yml) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 2) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-006** | PostgreSQL Durable Job Queue Worker Process (`SKIP LOCKED`, Zero BullMQ) | Spec §7, §28, ADR-002 | Sai Krishnaa | [`services/worker/src/worker.service.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/worker/src/worker.service.ts) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-007** | Worker Signal Handling & Graceful Shutdown (SIGTERM/SIGINT) | Spec §28, Profile L | Sai Krishnaa | [`services/worker/src/main.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/worker/src/main.ts) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-008** | Worker Execution Profiles Adaptation (`WORKER_ENABLED` flag) | Spec §4, §24, ADR-005 | Sai Krishnaa | [`services/worker/src/worker.service.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/worker/src/worker.service.ts) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 3) | **PASS — automated** | EV-007 / PR #7 |
| **REQ-CMP-009** | Automated Container Infrastructure Verification Suite & Zero Secrets Audit | Spec §15, §24 | Sai Krishnaa | [`tests/container-infrastructure-verification.test.mjs`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/tests/container-infrastructure-verification.test.mjs) | `node --test tests/container-infrastructure-verification.test.mjs` (Suite 5) | **PASS — automated** | EV-007 / PR #7 |

---

## 8. Profile Coverage Status

- **Profile H (Hosted Public Portfolio):**
  - Architecture: Vercel (Frontend) + Render (API, `WORKER_ENABLED=false`) + Supabase (Postgres) + Upstash (Redis).
  - Remediation Mode: Strictly locked to `simulate`.
  - Cost: Verified $0 spending ceiling.
- **Profile L (Complete Local Product):**
  - Architecture: Docker Compose with NestJS API, PostgreSQL durable job worker (`SKIP LOCKED`), local Prometheus, Loki, Tempo.
  - Queue Decision: Frozen to transactional `background_jobs` table (no BullMQ).
- **Profile E (Optional Time-Boxed EC2 Proof):**
  - Architecture: Owner-controlled temporary AWS instance with immediate teardown policy.
