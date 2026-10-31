# SentinelOps — Architectural Decision Records (ADRs)

> **Document Status:** Authoritative Decision Registry  
> **Traceability:** Spec §4.3, §7, §8, §10, §15, §28, §29  
> **Last Updated:** 2026-10-31  
> **Authors:** Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)  

---

## 1. Decision Registry Index

| ADR ID | Document File | Decision Title | Status | Authors | Core Architectural Invariant |
|---|---|---|---|---|---|
| **ADR-001** | [`ADR-001-postgres-authoritative-store.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-001-postgres-authoritative-store.md) | PostgreSQL as Single Source of Truth | **Accepted** | Sai Krishnaa | "Postgres is Truth, Redis is Cache". PostgreSQL is authoritative for incidents, jobs, runbooks, and audit logs. |
| **ADR-002** | [`ADR-002-postgres-durable-job-queue.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-002-postgres-durable-job-queue.md) | PostgreSQL Durable Transactional Queue | **Accepted** | Sai Krishnaa | Background queue uses `FOR UPDATE SKIP LOCKED`. BullMQ is strictly prohibited. |
| **ADR-003** | [`ADR-003-redis-ephemeral-cache-and-rate-limiting.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-003-redis-ephemeral-cache-and-rate-limiting.md) | Redis Ephemeral Cache & Sliding Rate Limiting | **Accepted** | Sai Krishnaa | Redis is strictly non-authoritative. System degrades gracefully to PostgreSQL on Redis outage. |
| **ADR-004** | [`ADR-004-bounded-langgraph-investigation-engine.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-004-bounded-langgraph-investigation-engine.md) | Bounded LangGraph Investigation Engine | **Accepted** | Sai Krishnaa | Parameterized read-only queries with strict timeouts. Unrestricted prompt-to-SQL or prompt-to-shell is prohibited. |
| **ADR-005** | [`ADR-005-execution-profiles-h-l-e.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-005-execution-profiles-h-l-e.md) | Triple Execution Profiles (H / L / E) | **Accepted** | Sai Krishnaa, Shylesh Kumar | Formalizes Profile H (Hosted Portfolio, $0 spend), Profile L (Local Docker Compose), and Profile E (EC2 Proof). |
| **ADR-006** | [`ADR-006-simulated-only-remediation-engine.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-006-simulated-only-remediation-engine.md) | Simulated-Only Remediation Engine & Dry-Run Guardrails | **Accepted** | Sai Krishnaa, Shylesh Kumar | `REMEDIATION_EXECUTION_MODE` is locked to `simulate`. Automated actions against live infrastructure are disabled. |
| **ADR-007** | [`ADR-007-read-only-model-context-protocol-boundary.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/adr/ADR-007-read-only-model-context-protocol-boundary.md) | Read-Only Model Context Protocol Boundary | **Accepted** | Sai Krishnaa, Shylesh Kumar | `MCP_ENABLED` is false by default. Read-only queries only over local `stdio`. Mutating actions forbidden. |

---

## 2. Decision Precedence & Modification Rules
1. Decisions recorded in this registry are binding across both backend and frontend development.
2. Architecture decisions can only be altered or superseded through a formal new ADR approved by both Sai Krishnaa and Shylesh Kumar.
3. No code or configuration changes may violate the invariants established in ADR-001 through ADR-007.
