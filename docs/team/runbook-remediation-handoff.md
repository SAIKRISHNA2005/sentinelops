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

