# ADR-001: PostgreSQL as Single Source of Truth ("Postgres is Truth, Redis is Cache")

> **Status:** Accepted  
> **Milestone:** Architecture & Service Boundaries  
> **Decider:** Sai Krishnaa (Backend & Platform Lead)  
> **Consulted:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §4.2, §5, §9, Appendix Q.3  
> **Date:** 2026-10-28  

---

## Context & Problem Statement

Distributed operations platforms require consistent, tamper-evident, and durable data storage for incidents, telemetry citations, audit events, and remediation state transitions. When incorporating caching technologies like Redis, architectural ambiguity frequently arises regarding state ownership, distributed cache invalidation, and split-brain failures during cache outages.

We must decide: Which datastore is the authoritative state owner, and what is the exact operational role of Redis?

---

## Decision Drivers

1. **Zero Data Loss on Cache Eviction / Outage:** An eviction, restart, or quota exhaustion of Redis must never cause incident loss or corrupt the state machine.
2. **ACID Transactions:** State transitions (e.g. approving a remediation action and writing an audit event) must execute atomically.
3. **Optimistic Concurrency:** Concurrent updates from multiple responders must be rejected reliably using sequential versioning.
4. **Relational & JSON Integrity:** Correlated telemetry citations and hypothesis graphs require relational integrity with flexible JSONB storage.

---

## Considered Options

- **Option A:** Hybrid Dual-Authoritative Store (Incidents in PostgreSQL, active jobs and locks in Redis via BullMQ).
- **Option B:** Single Authoritative Store in PostgreSQL; Non-Authoritative Accelerator in Redis ("Postgres is Truth, Redis is Cache").
- **Option C:** Pure Document Store (MongoDB / DynamoDB).

---

## Decision Outcome

**Chosen Option: Option B — Single Authoritative Store in PostgreSQL.**

PostgreSQL is the sole authoritative store for all system state:
- Incidents, timeline events, evidence associations, and runbooks.
- Asynchronous durable job records (`background_jobs`).
- Security audit events and user identity roles.

Redis (Upstash in Profile H, Redis 7 in Profile L) is strictly classified as a **non-authoritative ephemeral accelerator**:
- Read caching for service health summaries and metric trendlines.
- Distributed sliding-window rate limiting.
- Ephemeral SSE channel coordination.

### Invariants Enforced:
1. **Cache Misses are Safe:** If Redis is down, unreachable, or wiped, the application falls back to direct PostgreSQL reads without errors.
2. **No Authoritative State in Redis:** No incident state or job payload exists solely in Redis memory.
3. **Optimistic Locking:** PostgreSQL enforces entity version increments (`version = version + 1 WHERE version = :expected`).

---

## Pros & Cons

### Pros
- Eliminates split-brain bugs and cache invalidation consistency nightmares.
- Full transactional guarantees across incident updates and audit log writes.
- High resilience during Upstash free-tier quota limits (graceful degradation to direct DB reads).

### Cons
- High-frequency read queries must be carefully indexed with composite B-tree and GIN indexes in PostgreSQL.

