# SentinelOps Data Model Specification

> **Authoritative Specification:** Spec §8.1, §8.2, §15, Appendix O.3, Appendix Q.3  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Final Implementation  

---

## 1. System Entity-Relationship (ER) Diagram

The following Mermaid diagram outlines the authoritative database schema implemented in PostgreSQL:

```mermaid
erDiagram
    PROFILES ||--o{ ORGANIZATION_MEMBERS : belongs_to
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : contains
    SERVICES ||--o{ SERVICE_DEPENDENCIES : sources
    SERVICES ||--o{ SERVICE_DEPENDENCIES : targets
    SERVICES ||--o{ INCIDENTS : suffers
    SERVICES ||--o{ DEPLOYMENTS : tracks
    SERVICES ||--o{ ALERTS : triggers
    SERVICES ||--o{ RUNBOOKS : guides

    INCIDENTS ||--o{ INCIDENT_EVENTS : logs
    INCIDENTS ||--o{ INVESTIGATIONS : initiates
    INCIDENTS ||--o{ REMEDIATION_PROPOSALS : proposes
    INCIDENTS ||--o{ ALERTS : associates

    INVESTIGATIONS ||--o{ EVIDENCE_ITEMS : gathers
    INVESTIGATIONS ||--o{ HYPOTHESES : evaluates
    HYPOTHESES ||--o{ HYPOTHESIS_EVIDENCE : references
    EVIDENCE_ITEMS ||--o{ HYPOTHESIS_EVIDENCE : backs

    RUNBOOKS ||--o{ RUNBOOK_VERSIONS : versions

    REMEDIATION_PROPOSALS ||--o{ APPROVALS : decides
    REMEDIATION_PROPOSALS ||--o{ ACTION_EXECUTIONS : executes
    ACTION_EXECUTIONS ||--o{ VERIFICATION_RESULTS : verifies

    AGENT_IDENTITIES ||--o{ AGENT_CAPABILITIES : grants
    AGENT_IDENTITIES ||--o{ AGENT_RUNS : executes
    AGENT_RUNS ||--o{ AGENT_RUN_STEPS : steps

    PROFILES {
        uuid id PK "Supabase Auth user ID"
        varchar email "Unique user email"
        varchar display_name "Human readable name"
        varchar role "admin | responder | viewer"
        timestamptz created_at
        timestamptz updated_at
    }

    SERVICES {
        uuid id PK
        varchar name "Unique service name"
        varchar tier "tier-1 | tier-2 | tier-3"
        varchar repository_url
        timestamptz created_at
        timestamptz updated_at
        timestamptz archived_at "Soft delete"
    }

    INCIDENTS {
        uuid id PK
        varchar incident_number UK "INC-XXXX format"
        varchar title
        varchar severity "critical | high | medium | low"
        varchar status "investigating | identified | mitigating | resolved"
        varchar environment "production | staging | development"
        uuid service_id FK
        text summary
        integer version "Optimistic concurrency"
        tsvector search_vector "Full-text search"
        timestamptz detected_at
        timestamptz updated_at
        timestamptz resolved_at
        timestamptz archived_at
    }

    BACKGROUND_JOBS {
        uuid id PK
        varchar type "Job type"
        varchar status "queued | claimed | completed | failed"
        jsonb payload
        integer attempts
        integer max_attempts
        timestamptz scheduled_for
        varchar locked_by
        timestamptz locked_at
        timestamptz completed_at
    }

    AUDIT_EVENTS {
        uuid id PK
        varchar actor_id
        varchar actor_type "user | system | worker"
        varchar event_type
        varchar target_type
        varchar target_id
        varchar outcome "success | failure | denied"
        varchar correlation_id
        jsonb metadata "Redacted, zero secrets"
        timestamptz occurred_at
    }

    REMEDIATION_PROPOSALS {
        uuid id PK
        uuid incident_id FK
        varchar action_type
        varchar target
        varchar status "proposed | approved | rejected | executed"
        integer version "Optimistic concurrency"
        varchar idempotency_key UK
        timestamptz expires_at
    }
```

---

## 2. Table Catalog & Data Invariants (Appendix Q.3)

All tables strictly enforce the project's data-consistency invariants:
1. **Timestamp Uniformity:** All timestamps are defined as `TIMESTAMPTZ` and stored in UTC.
2. **Identifier Standard:** All entity primary keys are UUID v4 generated via `uuid_generate_v4()`.
3. **Sequential Incident Numbering:** Incident numbers are generated from the `incident_number_seq` PostgreSQL sequence and formatted as `INC-%04d` (e.g. `INC-0001`). Numbers are non-reusable and never client-supplied.
4. **Optimistic Locking:** Mutable resources (`incidents`, `remediation_proposals`) include an integer `version` property starting at 1, incremented atomically on every update to guarantee concurrency safety (HTTP 409 Conflict on mismatch).
5. **Soft Deletion:** Core configuration entities (`services`, `runbooks`) utilize nullable `archived_at` timestamps rather than hard deletion.
6. **Append-Only Immutability:** The `audit_events` table enforces an un-bypassable database trigger (`trg_audit_events_immutable`) that throws an exception on any attempt to execute `UPDATE` or `DELETE` operations.

---

## 3. Index & Search Inventory (§8.2)

| Table | Index Name | Columns / Expressions | Type / Purpose |
| :--- | :--- | :--- | :--- |
| `incidents` | `idx_incidents_status_severity` | `(status, severity) WHERE archived_at IS NULL` | B-tree partial index for active dashboard queries |
| `incidents` | `idx_incidents_search` | `search_vector` | GIN index for full-text search across incident titles & summaries |
| `incidents` | `idx_incidents_detected_at` | `(detected_at DESC)` | Chronological triage ordering |
| `runbook_versions` | `idx_runbook_versions_search` | `search_vector` | GIN index for operational runbook full-text retrieval |
| `background_jobs` | `idx_jobs_pickup` | `(status, scheduled_for, priority, created_at) WHERE status = 'queued'` | Queue worker polling with `FOR UPDATE SKIP LOCKED` |
| `background_jobs` | `idx_jobs_locked` | `(status, locked_at) WHERE status = 'claimed'` | Stale lease detection and recovery |
| `audit_events` | `idx_audit_events_occurred` | `(occurred_at DESC)` | Chronological audit trail lookup |
| `audit_events` | `idx_audit_events_target` | `(target_type, target_id, occurred_at DESC)` | Target-specific audit history lookup |
| `alerts` | `idx_alerts_dedupe` | `(deduplication_key, started_at DESC)` | Incident alert deduplication lookup |

---

## 4. Row-Level Security (RLS) Policy Summary

In accordance with Spec §8.2 and Appendix N.5, RLS is enabled with default-deny on every application table.

| Table | Target Role | Permitted Actions | Policy Rule / Expression |
| :--- | :--- | :--- | :--- |
| `profiles` | `authenticated` | `SELECT` | `id = auth.uid()` (users can read only their own profile) |
| `profiles` | `service_role` | `ALL` | Full administrative bypass for API server |
| `incidents` | `authenticated` | `SELECT` | `archived_at IS NULL` (read-only for authenticated operators) |
| `services` | `authenticated` | `SELECT` | `true` (service catalog is visible to authenticated users) |
| `runbooks` | `authenticated` | `SELECT` | `archived_at IS NULL` |
| `background_jobs` | `anon` / `authenticated` | *None* | Explicitly revoked; accessible only via `service_role` worker |
| `audit_events` | `anon` | *None* | Revoked |
| `audit_events` | `authenticated` | `SELECT` | Auditing read-only; `UPDATE` and `DELETE` revoked |
| `audit_events` | `service_role` | `INSERT`, `SELECT` | Append-only event ingestion |

---

## 5. Free-Tier Quota & Retention Budget

Under the Supabase Free Tier constraint (500 MB database quota):
- **Incidents & Audit Events:** Retained indefinitely for demo/portfolio; table triggers and index sizes are bounded.
- **Durable Background Jobs:** Completed and cancelled jobs older than 14 days are pruned via periodic maintenance sweeps.
- **Synthetic Demo Data:** Reset on-demand via the demo reset API (`demo:reset`), which cleans rows tagged `is_fixture = true` or associated with `demo_scenario_runs`.
- **Telemetry Snapshots:** Raw telemetry is retained inside local Loki/Prometheus containers rather than bloated PostgreSQL storage.

