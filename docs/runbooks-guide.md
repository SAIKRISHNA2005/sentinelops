# SentinelOps — Runbooks & Operational Knowledge Guide

> **Document Status:** Authoritative Backend Specification  
> **Traceability:** Spec §6 (Features 7, 11), Appendix J  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Last Updated:** 2026-10-31  

---

## 1. Overview & Operational Model

SentinelOps maintains an authoritative, version-controlled library of Standard Operating Procedures (SOPs) and runbooks. This knowledge base serves both human incident responders and AI investigation agents.

### Key Tenets:
1. **Immutable Versioning:** Runbook edits never overwrite existing records. Each update creates an immutable `runbook_versions` record ($v+1$) and updates `runbooks.current_version`. Past incidents and investigation reports reference exact version IDs, preserving auditability.
2. **Untrusted Input to AI:** Runbook content is treated as **untrusted input** by the AI investigation runtime. The agent may cite runbook IDs and excerpt diagnostic steps, but it can **never** execute runbook text directly as an arbitrary command.
3. **Full-Text Search Baseline:** Search is powered natively by PostgreSQL Full-Text Search (`tsvector` / `tsquery`) with GIN indexing over titles, symptoms, and mitigation content.
4. **Soft Deletion:** Runbooks are archived by timestamping `archived_at`. They are excluded from active search queries by default unless explicitly requested.

---

## 2. Canonical Runbooks Catalog (Appendix J)

The system includes 6 pre-seeded canonical runbooks covering standard failure modes:

| Slug | Title | Category | Error Signature | Primary Target |
|---|---|---|---|---|
| `checkout-db-pool-exhaustion` | Database Connection Pool Saturation & Recovery | Database | `e3a89012f4b1` | `checkout-api` |
| `inventory-dependency-timeout` | Inventory Dependency Timeout & Circuit Breaker SOP | Performance | `b7f921a4c8e2` | `inventory-api` |
| `payment-gateway-timeout` | External Payment Gateway Intermittent Failures | Networking | `d8a176e02f9c` | `checkout-api` |
| `memory-leak-restart` | Memory Leak & Elevated Latency Without Errors | Performance | `a94b3c21e05d` | `checkout-api` |
| `bad-deployment-rollback` | High 5xx Error Rate After Deployment Rollback SOP | Deployment | `9f8a41b2c6d3` | `checkout-api` |
| `queue-backlog-worker-scale` | Queue Backlog & Worker Consumer Scaling | Queue | `f108c34e91d0` | `notification-worker` |

### Required Runbook Sections:
Every runbook version must define structured sections:
1. **Symptoms:** User-facing degradation signals, HTTP error codes, and log alerts.
2. **Diagnostics:** Step-by-step verification queries (PromQL, LogQL, container probes).
3. **Mitigation:** Recommended safe remediation actions from the allowlisted catalog.
4. **Rollback:** Specific reversion procedures if the mitigation causes unforeseen regression.
5. **Escalation:** Team escalation contacts and SLA thresholds for Sev-1 declaration.

---

## 3. Similar Incident Retrieval & Error Signatures (Feature 11)

When an incident occurs, the `find_similar_incidents` engine computes a 12-hex SHA-1 error signature by stripping dynamic request IDs, IP addresses, timestamps, and memory addresses from log messages.

### Search Algorithm:
1. Matches exact `error_signature` against past resolved incidents.
2. Falls back to service topology and full-text keyword ranking.
3. Presents prior resolutions along with a boolean flag indicating whether the earlier resolution actually succeeded.
4. Appends the mandatory disclaimer:
   > *"Textual similarity does NOT prove identical root cause. Always verify current service telemetry."*

