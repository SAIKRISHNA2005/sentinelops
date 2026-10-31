# SentinelOps Failure Lab — Fault Injection & Resilience Register

> **Traceability:** Spec Appendix P.5, §15, §25, Appendix Q.3  
> **Authors:** Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend & Product Lead)  
> **Status:** Fully Tested & Traceable  

---

## 1. Resilience Invariants

SentinelOps adheres to strict failure resilience principles:
1. **Graceful Degradation:** The platform must degrade visibly, surface honest warnings, and never crash unhandled.
2. **Postgres is Truth, Redis is Cache (ADR-003):** Transient cache outages must never cause data corruption, drop background jobs, or fail user queries.
3. **Fail-Closed on Auth, Fail-Open on Cache:** Security boundaries strictly fail closed (401/403); ephemeral performance caches fail open to PostgreSQL.
4. **Never Fabricate Success:** Systems under degraded conditions must clearly state source unavailability or missing evidence rather than hallucinating artificial health.

---

## 2. Appendix P.5 Mandatory Failure Scenarios & Traceability Matrix

| Case ID | Injected Fault Condition | Expected System Behavior & Safeguard | Mapped Test File | Test Case Name | Result |
|---|---|---|---|---|---|
| **FL-01** | Loki log store unavailable / connection refused | Degrades to empty/fixture logs, surfaces `SourceUnavailable` with reason `LOKI_UNAVAILABLE`, zero HTTP 500 crashes. | `tests/failure-lab-verification.test.mjs` | `FL-01: Loki unavailable should degrade gracefully without server crash` | PASS |
| **FL-02** | Prometheus metrics endpoint unreachable | Degrades to empty timeseries, UI surfaces warning badge, backend returns 200 with truthful empty metric series. | `tests/failure-lab-verification.test.mjs` | `FL-02: Prometheus unavailable should return empty series with warning` | PASS |
| **FL-03** | Tempo distributed tracing offline | Degrades to empty trace view, indicates tracing offline without interrupting incident correlation. | `tests/failure-lab-verification.test.mjs` | `FL-03: Tempo unavailable should degrade trace correlation gracefully` | PASS |
| **FL-04** | Supabase transient database connection error | Retries with exponential backoff; if persistent, returns RFC 7807 503 Service Unavailable without leaking connection string. | `tests/failure-lab-verification.test.mjs` | `FL-04: Supabase transient failure should retry then return RFC 7807 503` | PASS |
| **FL-05** | Upstash Redis unreachable or 500ms timeout exceeded | Fail-open to PostgreSQL (ADR-003); 500ms AbortController cancels fetch; zero dropped jobs or failed user queries. | `tests/failure-lab-verification.test.mjs` | `FL-05: Redis outage and timeout should fail open to PostgreSQL` | PASS |
| **FL-06** | LLM provider timeout (>10s) | Bounded timeout triggers; provider router trips cooldown and falls back to deterministic rule engine without hanging. | `tests/failure-lab-verification.test.mjs` | `FL-06: LLM timeout should trigger fallback to deterministic engine` | PASS |
| **FL-07** | LLM provider authentication failure (401/403) | Trips circuit breaker into `misconfigured` cooldown immediately with zero retries; switches to deterministic engine. | `tests/failure-lab-verification.test.mjs` | `FL-07: LLM auth error should trip circuit breaker with zero retries` | PASS |
| **FL-08** | LLM provider rate limit (429) | Retries with exponential backoff up to `maxRetries`; if exhausted, falls back to secondary provider or rule engine. | `tests/failure-lab-verification.test.mjs` | `FL-08: LLM rate limit should retry then fall back gracefully` | PASS |
| **FL-09** | Malformed structured output from LLM | Caught by Zod output schema parser; invalid/hallucinated fields stripped, falls back to deterministic diagnostic finding. | `tests/failure-lab-verification.test.mjs` | `FL-09: Malformed LLM output should be rejected by Zod schema` | PASS |
| **FL-10** | Unknown / hallucinated evidence ID cited by LLM | Hallucination defense inspects cited IDs against actual correlated evidence; ungrounded IDs stripped, citation confidence lowered to 0. | `tests/failure-lab-verification.test.mjs` | `FL-10: Unknown evidence ID should be detected and stripped` | PASS |
| **FL-11** | Bounded tool execution timeout | Tool execution deadline reached; AbortSignal cancels operation and returns partial failure status without freezing agent graph. | `tests/failure-lab-verification.test.mjs` | `FL-11: Tool timeout should abort execution cleanly via AbortSignal` | PASS |
| **FL-12** | Invalid tool arguments passed to allowlisted tool | Zod schema validation throws 400 Bad Request; rejects execution before running backend handler. | `tests/failure-lab-verification.test.mjs` | `FL-12: Invalid tool arguments should be rejected by Zod schema` | PASS |
| **FL-13** | Stale runbook execution attempt | Optimistic concurrency check verifies version; rejects concurrent execution with HTTP 409 Conflict. | `tests/failure-lab-verification.test.mjs` | `FL-13: Stale runbook update should fail with HTTP 409 Conflict` | PASS |
| **FL-14** | Duplicate alert burst for active incident | Alert routing engine correlates service and fingerprinted alert, deduplicates idempotently without creating duplicate incident rows. | `tests/failure-lab-verification.test.mjs` | `FL-14: Duplicate alert burst should attach to active incident` | PASS |
| **FL-15** | Target microservice already recovered prior to remediation | Pre-flight health check detects service error rate has returned to nominal; cancels destructive action and marks incident resolved. | `tests/failure-lab-verification.test.mjs` | `FL-15: Already recovered service should abort remediation safely` | PASS |
| **FL-16** | Simulated rollback failure | Simulated failure triggers error condition; transitions execution to `FAILED` status, records compensation instructions. | `tests/failure-lab-verification.test.mjs` | `FL-16: Rollback simulation failure should transition to FAILED state` | PASS |
| **FL-17** | Post-remediation verification health check failure | Post-flight health verification fails assertions; flags incident as `mitigating_failed` and alerts human on-call. | `tests/failure-lab-verification.test.mjs` | `FL-17: Health check failure should flag incident for manual review` | PASS |
| **FL-18** | Permission denied on mutating action by Viewer role | RBAC guard intercepts request; returns RFC 7807 HTTP 403 Forbidden with zero database mutation. | `tests/failure-lab-verification.test.mjs` | `FL-18: Viewer role mutation attempt should return HTTP 403 Forbidden` | PASS |
| **FL-19** | Operator rejects proposed remediation plan | Transition to `REJECTED` state; locks execution, logs operator rejection reason to immutable audit timeline. | `tests/failure-lab-verification.test.mjs` | `FL-19: Operator rejection should lock plan and record audit reason` | PASS |
| **FL-20** | Worker process crash while job is executing | Job status remains `running` until lease expires; active worker reclaims job via `FOR UPDATE SKIP LOCKED`. | `tests/failure-lab-verification.test.mjs` | `FL-20: Worker crash should allow job recovery upon lease expiry` | PASS |
| **FL-21** | Worker queue lease expiry on stalled task | Lease timeout exceeded; background job queue re-enqueues job and increments attempt counter. | `tests/failure-lab-verification.test.mjs` | `FL-21: Lease expiry should increment attempts and re-enqueue job` | PASS |
| **FL-22** | Duplicate job delivery across worker threads | Transactional row-level lock (`FOR UPDATE SKIP LOCKED`) ensures only one worker thread claims and processes the job. | `tests/failure-lab-verification.test.mjs` | `FL-22: Duplicate job delivery should be prevented by SKIP LOCKED` | PASS |
| **FL-23** | User cancels running investigation | Abort signal terminates active investigation graph; status transitions to `CANCELLED` and partial evidence is retained. | `tests/failure-lab-verification.test.mjs` | `FL-23: Cancelled investigation should abort graph cleanly` | PASS |
| **FL-24** | Remediation approval TTL expired | Approval timestamp older than TTL (e.g. 60m); execution rejected with HTTP 400 Bad Request / 409 Conflict. | `tests/failure-lab-verification.test.mjs` | `FL-24: Expired approval should be rejected before execution` | PASS |
| **FL-25** | Proposal version changed between review and approval | Optimistic lock check fails (`proposalVersion !== activeVersion`); returns HTTP 409 Conflict. | `tests/failure-lab-verification.test.mjs` | `FL-25: Changed proposal version should reject execution with 409` | PASS |
| **FL-26** | Server-Sent Events (SSE) connection drop / proxy buffering | Web client detects stream disconnect, initiates automatic reconnect, and falls back to REST polling. | `tests/failure-lab-verification.test.mjs` | `FL-26: SSE disconnect should fall back to polling seamlessly` | PASS |
| **FL-27** | External AI provider disabled (`LLM_EXTERNAL_DATA_ENABLED=false`) | Provider router bypasses all external network calls; executes deterministic rule engine with zero provider latency. | `tests/failure-lab-verification.test.mjs` | `FL-27: External provider disabled should route to deterministic rule engine` | PASS |
| **FL-28** | Synthetic fixture source file missing or corrupted | Source adapter returns structured `SourceUnavailable` with reason `FIXTURE_MISSING` instead of throwing unhandled exception. | `tests/failure-lab-verification.test.mjs` | `FL-28: Missing fixture source should return SourceUnavailable gracefully` | PASS |
| **FL-29** | Secret-redaction regression attempt | Redactor pipeline recursively inspects inputs and scrubs JWTs, AWS keys, GitHub tokens, emails, and credit cards. | `tests/failure-lab-verification.test.mjs` | `FL-29: Redaction regression attempt should catch and scrub all credentials` | PASS |

