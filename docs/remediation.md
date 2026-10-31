# SentinelOps — Remediation Architecture & Verification Engine

> **Document Status:** Authoritative Backend Specification  
> **Traceability:** Spec §6 (Features 8, 9), §10, Appendix B.2, B.5, Appendix C, ADR-006  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Last Updated:** 2026-10-31  

---

## 1. Overview & Architectural Principles

SentinelOps implements a strictly bounded, version-bound, and verifiable remediation system governed by the core architectural tenet: **"Simulated-Only Remediation on Production & Public Surfaces"** (ADR-006).

### Core Principles:
1. **No Arbitrary Commands:** There is no generic shell, SQL, or arbitrary command execution endpoint. Every action belongs to a typed, allowlisted catalog validated by Zod.
2. **Version-Bound Approvals:** Approvals bind immutably to a specific `proposal_version`, parameters hash (SHA-256), and preconditions snapshot. Any subsequent edit immediately invalidates prior approvals.
3. **Zero Network Write Path in Simulation:** The `SimulatedExecutor` is a dedicated class with zero network dependencies (no HTTP clients, no sockets), guaranteeing safe, side-effect-free simulation.
4. **Deterministic Verification:** A handler HTTP 200 response is **never** accepted as proof of recovery. Verification requires fresh post-action telemetry samples evaluated against baseline and alert thresholds.
5. **Human-in-the-Loop Authority:** AI agent identities are strictly prohibited from approving proposals. Public demo visitors have read-only Viewer access.

---

## 2. Typed Remediation Action Catalog

| Action Type (`action_type`) | Validated Parameters (Zod) | Target Scope | Preconditions | Risk | Rollback Plan | Effect in `simulate` Mode | Effect in `demo` Mode |
|---|---|---|---|---|---|---|---|
| **`restart_demo_service`** | `{ service: enum(demo services) }` | `checkout-api`, `inventory-api`, `notification-worker` | Service exists; not restarted within last 5 minutes | Low | n/a (Idempotent restart) | Emits simulated execution log, flushes simulated connection sockets | Dispatches `POST /control/restart` to internal demo microservice |
| **`rollback_demo_deployment`** | `{ service: string, targetVersion: string }` | Demo services | Target version exists and differs from active version | Medium | Redeploy forward version | Simulates deployment rollback, marks scenario rolled back | Dispatches `POST /control/version` with target tag |
| **`disable_demo_feature_flag`** | `{ service: string, flag: string }` | Demo services | Flag is currently active in configuration | Low | Re-enable flag | Simulates configuration toggle to false | Dispatches `POST /control/flags` |
| **`clear_demo_test_queue`** | `{ queue: enum(demo queues) }` | `notifications`, `orders`, `dead-letter` | Queue depth > 0; environment is demo | Medium | None (Data loss in demo queue) | Simulates queue drain, evacuates messages to dead-letter | Dispatches `DELETE /control/queue` |
| **`simulate_remediation`** | `{ scenarioId: string, effect: enum('improve', 'no_change') }` | Synthetic test scenarios | Target scenario is active | None | n/a | Deterministically applies scenario effect for verification testing | Deterministically applies scenario effect for verification testing |

---

## 3. Proposal Lifecycle State Machine (Appendix B.2)

```mermaid
stateDiagram-v2
    [*] --> PROPOSED : Created by Responder/AI
    PROPOSED --> PENDING_APPROVAL : Submitted for review
    PENDING_APPROVAL --> APPROVED : Approved by Operator/Admin
    PENDING_APPROVAL --> REJECTED : Rejected with reason
    PROPOSED --> CANCELLED : Cancelled
    PENDING_APPROVAL --> CANCELLED : Cancelled
    APPROVED --> CANCELLED : Cancelled
    PENDING_APPROVAL --> EXPIRED : Expiry window passed
    APPROVED --> EXPIRED : Expiry window passed
    
    state "Edit Proposal" as Edit
    PENDING_APPROVAL --> Edit : User edits parameters
    APPROVED --> Edit : User edits parameters
    Edit --> PENDING_APPROVAL : Increments proposal_version & invalidates approvals
    
    APPROVED --> EXECUTING : Authorized execution request
    EXECUTING --> SIMULATED : Completed in simulate mode
    EXECUTING --> SUCCEEDED : Completed in demo mode
    EXECUTING --> FAILED : Precondition failed or error
```

### Lifecycle Transition Invariants:
1. **Editing Increments Version:** Any edit to a proposal's parameters, risk, rollback plan, or preconditions increments `proposal_version`, resets status to `PENDING_APPROVAL`, and discards prior approval records.
2. **Approval Validity:** An approval is valid only if `approval.proposal_version == proposal.version` and `now() < approval.expires_at` (evaluated using server/database time, never client-supplied clocks).
3. **Execution Guard:** Execution requires status `APPROVED`, matching version, passing preconditions, and an `Idempotency-Key` header.

---

## 4. Post-Action Verification Algorithm (Appendix B.5, Feature 9)

```mermaid
flowchart TD
    A["Execution Finished"] --> B["Wait Post-Action Window (5s-15s)"]
    B --> C["Query Fresh Telemetry Samples (N=3)"]
    C --> D{"Telemetry Source Available & Healthy?"}
    D -- No --> E["Outcome: UNKNOWN (Data source error)"]
    D -- Yes --> F{"Sample Count >= N (default 3)?"}
    F -- No --> G["Outcome: UNKNOWN (Insufficient samples)"]
    F -- Yes --> H{"All samples <= alertThreshold AND <= baseline * 1.2?"}
    H -- Yes --> I["Outcome: IMPROVED (Recovery verified)"]
    H -- No --> J{"Any sample >= alertThreshold?"}
    J -- Yes --> K["Outcome: NOT_IMPROVED (Degradation persists)"]
    J -- No --> I
```

### Invariants:
- A 200 OK HTTP response from an execution handler is **not** recovery proof.
- If telemetry is missing, unreachable, or corrupted, verification returns `UNKNOWN` with `isConclusive: false`.
- Never automatically resolve an incident upon a single good metric sample; incident closure remains a human action.

