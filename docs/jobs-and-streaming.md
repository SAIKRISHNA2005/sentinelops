# Durable Background Jobs & Streaming Architecture

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec Section 7, Section 13, Section 28, ADR-002  
> **Status:** Authoritative  

---

## 1. Architectural Overview & Invariants

SentinelOps relies on PostgreSQL as the sole authoritative transactional queue for durable background jobs (`background_jobs` table). In accordance with **ADR-002** ("Postgres is Truth, Redis is Cache"), no external Redis queue abstractions (such as BullMQ) are permitted in v1. Redis is strictly limited to ephemeral caching and rate limiting.

### Core Invariants:
1. **Single Store of Truth:** All job status transitions, execution records, payloads, and event timelines reside authoritatively in PostgreSQL.
2. **Zero Redis Polling Charges:** Eliminates continuous TCP Redis polling, avoiding idle operational costs on hosted providers.
3. **Database Time Authoritative:** All lease acquisitions, heartbeat renewals, timeouts, and backoff schedules are evaluated strictly using database time (`NOW()`), immune to worker clock drift.
4. **Execution Profile Duality:**
   - **Profile H (Hosted Portfolio):** `WORKER_ENABLED=false`. Operates strictly via synchronous, bounded fixture execution within HTTP request timeouts.
   - **Profile L (Local Compose):** `WORKER_ENABLED=true`. Runs an independent background worker daemon continuously polling PostgreSQL.

---

## 2. Job Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> queued: Enqueue (Idempotency Key)
    queued --> claimed: FOR UPDATE SKIP LOCKED
    claimed --> running: Worker Heartbeat Active
    running --> running: Heartbeat Extension
    running --> queued: Transient Error (Backoff Delay)
    running --> completed: Success (Persist Result)
    running --> failed: Max Attempts Exceeded
    claimed --> queued: Stale Lease Recovered (Attempts < Max)
    claimed --> failed: Stale Lease Recovered (Attempts >= Max)
    queued --> cancelled: Operator / Admin Cancel
    claimed --> cancelled: Operator / Admin Cancel
    running --> cancelled: Operator / Admin Cancel
    completed --> [*]
    failed --> [*]
    cancelled --> [*]
```

### Supported Job Types:
- `investigation`: Autonomous multi-signal diagnostic investigation.
- `telemetry_digest`: Scheduled aggregation of logs and metric samples.
- `remediation_simulation`: Sandboxed dry-run of remediation proposals (ADR-006).
- `report_generation`: Compilation and rendering of incident executive summaries.
- `verification`: Post-incident diagnostic verification checks.
- `demo_scenario`: Synthetic cascade scenario progression.

---

## 3. Claiming Algorithm & Concurrency

Jobs are picked up atomically using PostgreSQL transactional row locking:

```sql
UPDATE background_jobs
SET status = 'claimed',
    locked_by = :workerId,
    locked_at = NOW(),
    lease_expires_at = NOW() + INTERVAL '60 seconds',
    updated_at = NOW()
WHERE id = (
  SELECT id
  FROM background_jobs
  WHERE status = 'queued'
    AND scheduled_for <= NOW()
  ORDER BY priority ASC, scheduled_for ASC, created_at ASC
  FOR UPDATE SKIP LOCKED
  LIMIT 1
)
RETURNING *;
```

- **Priority Tiering:** Priority `1` (emergency/critical) claims before `5` (normal) and `10` (background).
- **Concurrency Safety:** `FOR UPDATE SKIP LOCKED` guarantees that across multiple parallel workers, exactly one worker claims each job without lock contention or deadlocks.

---

## 4. Lease Management & Stale Recovery

### Heartbeat Extension
While executing long-running jobs, workers emit periodic heartbeats extending `lease_expires_at`:
$$\text{lease\_expires\_at} = \text{NOW()} + \text{JOB\_LEASE\_SECONDS}$$
Default lease duration is 60 seconds, with heartbeats dispatched every 5 to 15 seconds.

### Stale Lease Recovery
If a worker crashes or encounters an unhandled exception, its lease expires. Active workers scan and reclaim expired leases on startup and during each poll iteration:

```sql
SELECT id FROM background_jobs
WHERE status IN ('claimed', 'running')
  AND lease_expires_at <= NOW();
```

- If `attempts < max_attempts`: status reverts to `queued`, lock fields are cleared, and a `job.lease_recovered` event is appended.
- If `attempts >= max_attempts`: status transitions to `failed`, recording terminal failure reason.

---

## 5. Exponential Backoff Retries with Jitter

When a transient failure occurs, the retry delay is calculated using capped exponential backoff with randomized jitter to prevent thundering herd spikes:

$$\text{delay} = \min\left(60000\text{ ms},\; 2^{\text{attempt}} \times 2000\text{ ms}\right) + \text{UniformRandom}(0, 1000\text{ ms})$$

Next execution is scheduled at:
$$\text{scheduled\_for} = \text{NOW()} + \text{delay}$$

---

## 6. Append-Only Event Journal (`job_events`)

Every state transition is recorded in the append-only `job_events` table with strictly monotonic sequence numbers (`1, 2, 3...`):

| Sequence | Event Type | Description |
|---|---|---|
| `1` | `job.enqueued` | Job submitted with type, priority, and idempotency key. |
| `2` | `job.claimed` | Worker acquired exclusive lock and established initial lease. |
| `3` | `job.heartbeat` | Worker renewed lease expiration during execution. |
| `4` | `job.progress` | Incremental task progress (step, percentage, status). |
| `5` | `job.retried` | Transient error encountered; rescheduled with backoff. |
| `6` | `job.lease_recovered` | Expired lease detected and reclaimed after worker crash. |
| `7` | `job.cancelled` | Operator or Admin cancelled the job. |
| `8` | `job.completed` | Successful completion with structured output payload. |
| `9` | `job.failed` | Terminal failure after exceeding maximum attempts. |

---

## 7. Authenticated SSE Event Stream & Polling Fallback

### Streaming Contract (`GET /api/v1/jobs/:id/stream`)
- **Headers:** `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`, `X-Accel-Buffering: no`.
- **Heartbeats:** Emits `: heartbeat\n\n` comments every 15 seconds to prevent intermediary gateway / proxy timeouts.
- **Initial Hydration:** Emits `job.status` followed by all historical events from `job_events`.

### Frontend Reconnect & Polling Fallback:
If the SSE connection drops (e.g. proxy timeout or server restart):
1. The client catches connection closure and avoids clearing displayed progress.
2. Smoothly transitions to polling `GET /api/v1/jobs/:id` every 3 seconds.
3. Automatically attempts SSE reconnection using `Last-Event-ID` header to resume without duplicate event rendering.

