# Team Handoff: Runbooks, Similar Incidents, Version-Bound Approvals & Simulated Remediation

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** Runbook Schema & FTS, Similar Incidents, Action Catalogue, Version-Bound Approvals, Simulated-Only Execution & Deterministic Verification  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend domain services, data models, state machines, executors, and REST API endpoints for operational runbooks, similar incidents search, version-bound remediation proposals, approvals, simulated execution, and deterministic post-action verification.

### Key Capabilities Implemented:
1. **Runbook Schema & Full-Text Search (Spec Feature 7, Appendix J):**
   - CRUD management with immutable `runbook_versions` (every update creates a new version $v+1$; past incidents reference immutable version IDs).
   - Full-text search with ranking over title, symptoms, and mitigation content. Supports `"no relevant runbook found"` empty state.
   - Soft deletion via `archived_at` (excluded from default list queries).
   - Pre-seeded 6 canonical runbooks covering database saturation, dependency timeout, payment gateway errors, memory leaks, deployment rollback, and queue backlog.
2. **Similar Incidents Retrieval (Spec Feature 11):**
   - Query by normalized error signature and service topology.
   - Displays prior resolution and boolean indicator (`resolutionWorked: true | false`).
   - Appends mandatory disclaimer: *"Textual similarity does NOT prove identical root cause."*
3. **Remediation Action Catalogue & Validation (Spec Feature 8, Appendix C):**
   - Typed allowlist with strict Zod validation:
     - `restart_demo_service`: `{ service: enum(demo services) }`
     - `rollback_demo_deployment`: `{ service: string, targetVersion: string }`
     - `disable_demo_feature_flag`: `{ service: string, flag: string }`
     - `clear_demo_test_queue`: `{ queue: enum(demo queues) }`
     - `simulate_remediation`: `{ scenarioId: string, effect: enum('improve', 'no_change') }`
   - Preconditions evaluation before approval and execution.
   - Cryptographic parameter hashing (SHA-256) binding approvals to exact parameters.
4. **Version-Bound Approval State Machine (Spec Appendix B.2):**
   - States: `PROPOSED` $\to$ `PENDING_APPROVAL` $\to$ `APPROVED` $\to$ `EXECUTING` $\to$ `SUCCEEDED` | `FAILED` | `SIMULATED`; terminal exits `REJECTED`, `CANCELLED`, `EXPIRED`.
   - **Editing Invalidation:** Modifying a proposal increments `proposal_version`, immediately invalidating prior approvals and returning it to `PENDING_APPROVAL`.
   - **Approval Binding:** Approvals bind immutably to `proposal_version`, `paramsHash`, and preconditions snapshot.
   - **Anti-Agent & Anti-Self-Approval:** AI agents can NEVER approve remediation. Public Viewer role is rejected with HTTP 403 Forbidden.
   - Database/server time enforcement for TTL expiration.
5. **Simulated-Only Remediation Executors (ADR-006):**
   - `SimulatedExecutor`: Dedicated class with **zero network write path** (enforced by unit test).
   - `DemoExecutor`: Calls only synthetic microservice control endpoints on internal docker network.
   - Server-side startup lock enforcing `REMEDIATION_EXECUTION_MODE=simulate`.
6. **Deterministic Verification Engine (Spec Feature 9, Appendix B.5):**
   - Evaluates post-action telemetry samples ($N=3$).
   - Returns `IMPROVED` if post-window samples $\le$ baseline $\times 1.2$ or $<$ alert threshold.
   - Returns `NOT_IMPROVED` if still above alert threshold.
   - Returns `UNKNOWN` if sample count $< N$ or telemetry data source errored.
   - Explicit invariant: A 200 OK from an action executor is **never** treated as proof of recovery.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

Shylesh Kumar can import all required types directly from `@sentinelops/contracts`:

```typescript
import type {
  Runbook,
  RunbookVersion,
  RunbookSections,
  RunbookCategory,
  RunbookStatus,
  RunbookSearchResult,
  SimilarIncidentRecord,
  RemediationActionType,
  RemediationProposalStatus,
  RemediationRisk,
  ApprovalRecord,
  RemediationProposal,
  CreateProposalDto,
  UpdateProposalDto,
  ApproveProposalDto,
  RejectProposalDto,
  CancelProposalDto,
  ExecuteRemediationDto,
  ActionExecutionRecord,
  VerificationOutcome,
  VerificationResult,
} from '@sentinelops/contracts';
```

---

## 3. REST API Endpoints Reference

| Method | Endpoint | Authorization | Description |
|---|---|---|---|
| `GET` | `/api/v1/runbooks` | Viewer, Operator, Admin | List active runbooks (`category`, `serviceId`, `includeArchived`). |
| `GET` | `/api/v1/runbooks/search` | Viewer, Operator, Admin | Full-text search with ranked excerpts (`q`, `category`). |
| `GET` | `/api/v1/runbooks/:id` | Viewer, Operator, Admin | Get runbook metadata and available versions list. |
| `GET` | `/api/v1/runbooks/:id/versions/:version` | Viewer, Operator, Admin | Get specific historical immutable version. |
| `POST` | `/api/v1/runbooks` | Responder, Admin | Create a new runbook (v1). Viewer rejected with 403. |
| `PUT` | `/api/v1/runbooks/:id` | Responder, Admin | Update runbook (creates immutable version $v+1$). |
| `DELETE` | `/api/v1/runbooks/:id` | Admin | Soft-archive runbook (`archived_at`). |
| `GET` | `/api/v1/incidents/:id/similar` | Viewer, Operator, Admin | Retrieve similar incidents with prior resolutions and efficacy flags. |
| `GET` | `/api/v1/remediation/proposals` | Viewer, Operator, Admin | List remediation proposals (`incidentId`). |
| `GET` | `/api/v1/remediation/proposals/:id` | Viewer, Operator, Admin | Get proposal details, latest approval, and version. |
| `POST` | `/api/v1/remediation/proposals` | Responder, Admin | Propose an allowlisted remediation action. Viewer rejected with 403. |
| `PUT` | `/api/v1/remediation/proposals/:id` | Responder, Admin | Edit proposal (increments version, invalidates approvals). |
| `POST` | `/api/v1/remediation/proposals/:id/approve` | Operator, Admin | Approve proposal (binds to version). Supports `Idempotency-Key`. |
| `POST` | `/api/v1/remediation/proposals/:id/reject` | Operator, Admin | Reject proposal with reason. |
| `POST` | `/api/v1/remediation/proposals/:id/cancel` | Operator, Admin | Cancel proposal. |
| `POST` | `/api/v1/remediation/proposals/:id/execute` | Operator, Admin | Execute remediation in simulated mode. Supports `Idempotency-Key`. |
| `GET` | `/api/v1/remediation/executions/:id/verification` | Viewer, Operator, Admin | Get deterministic verification outcome (`IMPROVED`, `NOT_IMPROVED`, `UNKNOWN`). |

---

## 4. Frontend Integration Guidance for Shylesh Kumar

1. **Runbook Browser & Search UI:**
   - Display searchable list with category pills and error signature badges.
   - Version history dropdown enabling users to inspect past versions.
   - If search returns 0 matches, display clean empty state: *"No relevant runbook found. Consult standard escalation paths."*
2. **Similar Incidents Card:**
   - Display similar past incidents with resolution summary and badge: `Resolution Succeeded` (green) or `Resolution Failed` (red/amber).
   - Render mandatory disclaimer callout: *"Textual similarity does NOT prove identical root cause."*
3. **Remediation Review Panel:**
   - Render proposal cards displaying action type, target service, risk rating badge (`low`, `medium`, `high`), preconditions checklist, and rollback plan.
   - Version indicator pill (e.g., `v1`, `v2 (Modified - Needs Re-approval)`).
4. **Role Gating & Action Controls:**
   - For `viewer` role: Disable "Approve", "Reject", and "Execute" buttons with tooltip: *"Public Viewer mode is read-only. Action execution requires Operator or Admin role."*
   - For `operator` / `admin`: Provide confirmation modal dialog for approvals and execution.
5. **Simulated Execution & Verification Display:**
   - Visual banner: `[SIMULATED REMEDIATION: NO EXTERNAL WRITE PATH]`.
   - Verification outcome card displaying:
     - Outcome badge: `IMPROVED` (emerald), `NOT_IMPROVED` (red), `UNKNOWN` (amber).
     - Pre-action baseline vs post-action samples ($N=3$) metrics.
     - Notice that handler 200 OK is not recovery proof.

---

## 5. Frontend Deliverables by Shylesh Kumar

Shylesh Kumar has implemented, styled, and verified the complete UI/UX layer consuming Sai Krishnaa's backend contracts:

1. **Remediation Review Panel (`apps/web/components/remediation/RemediationReviewPanel.tsx`):**
   - Action type, target service, risk level pill, parameter hash, and evidence citation tags.
   - Live expiry countdown timer computing remaining minutes/seconds with visual expiration states.
   - Preconditions checklist showing passed/failed safety checks.
   - Rollback protocol display outlining compensating actions and step sequences.
   - Dynamic role-gated state controls adapting to proposal statuses (`proposed`, `pending_approval`, `approved`, `executing`, `simulated`, `rejected`, `cancelled`, `expired`).
   - Two-step confirmation modal with explicit checkbox confirmation of simulation mode before execution.
   - Distinctive simulation mode visual styling (`SIMULATION MODE — ZERO CLOUD MUTATION` badge).
   - Public Viewer boundary banner (Spec §24.2) explaining read-only access.
2. **Deterministic Verification Results Card (`apps/web/components/remediation/VerificationResultsCard.tsx`):**
   - Outcome badge (`IMPROVED`, `NOT_IMPROVED`, `UNKNOWN`) and $N=3$ sample counter badge.
   - Baseline vs post-action metrics delta comparison table (pre-action value, post-action window, target ceiling, status).
   - Scientific guardrail notice confirming handler 200 OK is never proof of recovery.
3. **Runbooks Management Console (`/runbooks`, `apps/web/components/runbooks/RunbooksConsole.tsx`):**
   - Category filter pills (`All SOPs`, `database`, `networking`, `deployment`, `incident_response`, `queue`, `performance`).
   - Search bar with full-text search input and clear button.
   - Responsive grid of Runbook cards with category badges, version numbers, service tags, and error signatures.
   - "No relevant runbook found" empty state with query guidance.
4. **Runbook Detail & Version Inspection Modal (`apps/web/components/runbooks/RunbookDetailModal.tsx`):**
   - Renders 5 canonical SOP sections (Symptoms, Diagnostics, Mitigation, Rollback, Escalation).
   - Version history selector dropdown ($v1, v2\dots$).
   - Version diff toggle comparing $v1$ vs $v2$ changes.
   - Archive runbook control (role-gated, disabled for Viewer).
5. **Similar Incidents Panel (`apps/web/components/runbooks/SimilarIncidentsPanel.tsx`):**
   - Renders historical incidents matching error signature / service / title.
   - Displays prior resolution text and truthful `resolutionWorked` badge (worked vs failed/ineffective).
   - Mandatory analytical disclaimer regarding similarity vs causation.
6. **Navigation & Incident Page Integration:**
   - Activated `/runbooks` link in the top navigation header (`Navbar.tsx`).
   - Embedded `RemediationReviewPanel` and `SimilarIncidentsPanel` directly into the incident triage detail workspace (`apps/web/app/incidents/[id]/page.tsx`).
7. **Offline Fixtures & API Client:**
   - Extended `apps/web/lib/api-client.ts` with typed methods for runbooks and proposals.
   - Seeded fallback fixtures in `apps/web/lib/remediation-fixtures.ts` and `apps/web/lib/runbook-fixtures.ts`.

---

## 6. Integration Verification & Automated Test Evidence

- **Frontend Verification Suite:** `tests/frontend-remediation-runbooks-verification.test.mjs` (15 tests passed across 8 suites).
- **Backend Verification Suite:** `tests/remediation-and-runbooks-verification.test.mjs` (20 tests passed across 8 suites).
- **Complete Monorepo Test Baseline:** **343 tests passing across 138 test suites** with zero failures.
- **Production Build:** `pnpm build` passed cleanly across all 14 workspace projects (Next.js 15.0.1, 9 routes compiled).
- **Zero Secrets Audit:** Scanned all frontend source and fixture files with 0 secrets detected.

