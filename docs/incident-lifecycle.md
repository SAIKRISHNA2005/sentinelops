# SentinelOps — Incident Lifecycle & State Machine

> **Status:** Authoritative  
> **Traceability:** Spec §6 Feature 4, Appendix B.1, Appendix Q.3  
> **Authors:** Sai Krishnaa (Backend Lead) & Shylesh Kumar (Frontend Lead)  

---

## 1. State Machine Specification (Appendix B.1)

SentinelOps models the incident lifecycle using an explicit, unidirectional finite state machine with strict reopen tracking. Clients and automated agents are strictly prohibited from setting arbitrary statuses; all state transitions must flow through the transition service.

```mermaid
stateDiagram-v2
    [*] --> open: Incident Detected / Created
    open --> acknowledged: Acknowledged by Responder
    open --> investigating: Direct Investigation
    open --> resolved: Direct Resolution (with Summary)

    acknowledged --> investigating: Investigation Commenced
    acknowledged --> mitigating: Fast-track Mitigation
    acknowledged --> resolved: Direct Resolution (with Summary)

    investigating --> identified: Root Cause Identified
    investigating --> mitigating: Workaround / Mitigation Deployed
    investigating --> resolved: Resolved (with Summary)

    identified --> mitigating: Mitigation Applied
    identified --> resolved: Resolved (with Summary)

    mitigating --> resolved: Verified Healthy (with Summary)

    resolved --> open: Reopened (Requires Justification)
```

---

## 2. Transition Rules Matrix

| From Status | Permitted Target Statuses | Requirements & Invariants |
| :--- | :--- | :--- |
| `open` | `acknowledged`, `investigating`, `resolved` | Initial ingestion state. Version incremented. |
| `acknowledged` | `investigating`, `mitigating`, `resolved` | Responder claims incident. |
| `investigating` | `identified`, `mitigating`, `resolved` | Automated investigation or human analysis active. |
| `identified` | `mitigating`, `resolved` | Root cause identified. |
| `mitigating` | `resolved` | Fix/workaround deployed; telemetry stabilizing. |
| `resolved` | `open` (**Reopen only**) | **Mandatory:** `reason` string required. Writes an entry to `incident_reopens`. |

### Validation Invariants
1. **Resolution Summary Requirement:** Any transition ending in `resolved` requires a non-empty `resolutionSummary` string explaining how the incident was mitigated.
2. **Reopen Justification Requirement:** Transitioning from `resolved` to `open` requires a non-empty `reason` string and writes an audit row to `incident_reopens`.
3. **Optimistic Locking:** Every transition payload must submit the current `version` integer. If the version in the database is newer, the request is rejected with `HTTP 409 Conflict`.
4. **No Direct Status PATCH:** Status fields are rejected in general `PATCH /api/v1/incidents/:id` requests. Status changes must route exclusively through `POST /api/v1/incidents/:id/transition`.

---

## 3. Optimistic Concurrency Control (Appendix Q.3)

To prevent lost updates in multi-operator or AI-agent environments:
1. Each incident record carries an integer `version` initialized to `1`.
2. Any state transition or field mutation increments `version` by `1`.
3. If an incoming mutation carries `version != current_version`, the server returns:
   ```json
   {
     "type": "https://sentinelops.dev/errors/concurrency-conflict",
     "title": "Optimistic Concurrency Conflict",
     "status": 409,
     "detail": "Incident has been updated by another responder or automated agent.",
     "currentVersion": 4,
     "submittedVersion": 3
   }
   ```
4. The frontend UI catches HTTP 409 errors and renders an actionable banner enabling the responder to reload the latest state without discarding draft notes.

---

## 4. Database-Backed Idempotency Protection

All mutation endpoints (`POST /api/v1/incidents`, `POST /api/v1/incidents/:id/transition`, `POST /api/v1/incidents/:id/assign`) support the `Idempotency-Key` HTTP header.

1. **Storage:** Tracked in PostgreSQL `idempotency_records` table with cryptographic request hash.
2. **Identical Replay:** If a client retries a request with the same `Idempotency-Key` and identical request body, the interceptor short-circuits execution and returns the original cached response.
3. **Payload Conflict:** If a client reuses an `Idempotency-Key` with a different request payload, the interceptor throws `HTTP 409 Conflict` (`IDEMPOTENCY_CONFLICT`).
4. **Timeouts:** Records expire cleanly after 24 hours based on database `CURRENT_TIMESTAMP`.

