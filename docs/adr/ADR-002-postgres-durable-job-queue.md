# ADR-002: PostgreSQL Transactional Durable Job Queue (No BullMQ)

> **Status:** Accepted  
> **Milestone:** Architecture & Service Boundaries  
> **Decider:** Sai Krishnaa (Backend & Platform Lead)  
> **Consulted:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §4.2, §5, §9, §28.3  
> **Date:** 2026-10-28  

---

## Context & Problem Statement

SentinelOps requires durable asynchronous processing for long-running investigations, telemetry correlation digests, and remediation simulations. Many Node.js applications default to BullMQ backed by Redis for queue management.

However, in SentinelOps:
1. Incident creation, timeline updates, and investigation job dispatching must occur within a single database transaction. With Redis-based queues (BullMQ), dual-write anomalies occur: a database commit might succeed while Redis job submission fails, or vice-versa.
2. In Profile H (hosted cloud on Render Free + Upstash Free), always-on background workers do not exist on Render's free tier, and Upstash commands are capped at 500k/month (which BullMQ polling loops would rapidly exhaust).

We must decide: What durable queue architecture guarantees transactional reliability and aligns with our free-tier cloud constraints?

---

## Decision Drivers

1. **Transactional Enqueueing:** Enqueueing an investigation job must commit atomically with the incident creation event in PostgreSQL.
2. **Crash & Restart Recovery:** If a worker process crashes mid-investigation, orphaned jobs must be automatically reclaimed without duplicate side-effects.
3. **No External Worker Dependency in Profile H:** Must support zero-worker synchronous fixture paths for the hosted public portfolio.
4. **Zero BullMQ / Redis Command Bloat:** Must not exhaust Upstash command quotas through continuous high-frequency polling.

---

## Considered Options

- **Option A:** BullMQ with Redis as queue broker.
- **Option B:** External Cloud Queue (AWS SQS / Google Cloud Tasks).
- **Option C:** Native PostgreSQL Transactional Queue using `background_jobs` table and `FOR UPDATE SKIP LOCKED`.

---

## Decision Outcome

**Chosen Option: Option C — Native PostgreSQL Transactional Queue with `FOR UPDATE SKIP LOCKED`.**

### Mechanism Specification:
1. **Schema:** A dedicated PostgreSQL table `background_jobs`:
   ```sql
   CREATE TABLE background_jobs (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     type VARCHAR(50) NOT NULL,
     status VARCHAR(20) NOT NULL DEFAULT 'queued',
     payload JSONB NOT NULL,
     attempts INT NOT NULL DEFAULT 0,
     max_attempts INT NOT NULL DEFAULT 3,
     lease_expires_at TIMESTAMPTZ,
     created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   );
   ```
2. **Worker Claiming Query:** Workers claim pending or expired jobs using non-blocking row-level locks:
   ```sql
   UPDATE background_jobs
   SET status = 'claimed',
       lease_expires_at = NOW() + INTERVAL '30 seconds',
       attempts = attempts + 1,
       updated_at = NOW()
   WHERE id = (
     SELECT id FROM background_jobs
     WHERE status = 'queued'
        OR (status = 'claimed' AND lease_expires_at < NOW())
     ORDER BY created_at ASC
     FOR UPDATE SKIP LOCKED
     LIMIT 1
   )
   RETURNING *;
   ```
3. **Profile Partitioning:**
   - **Profile L (Local Compose):** Dedicated worker process (`services/worker`) runs continuous lease polling loop.
   - **Profile H (Render Free):** `WORKER_ENABLED=false`. Hosted API runs lightweight synchronous investigations or pre-seeded fixtures directly without background polling.

---

## Pros & Cons

### Pros
- Zero dual-write inconsistencies: Jobs enqueue in the exact same transaction as the incident.
- Zero extra queue dependencies or Redis connection exhaustion.
- Highly observable: Standard SQL queries provide real-time queue depth, latency, and failure metrics.
- Complete crash recovery: Abandoned jobs automatically become eligible for reclaiming once `lease_expires_at < NOW()`.

### Cons
- High-throughput queueing (>5,000 jobs/sec) would generate table churn and vacuum overhead in Postgres; however, for incident management (10–100 jobs/day), Postgres capacity is more than 100x sufficient.

