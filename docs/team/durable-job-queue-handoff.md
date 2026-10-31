# Team Handoff: Durable Background Job Queue, Worker Engine & Job Status API

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** PostgreSQL Durable Queue, Worker Leases, Exponential Retries, Append-Only Event Journal & SSE Streaming Endpoints  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend PostgreSQL durable job queue, worker lease engine, exponential backoff retries with jitter, stale lease recovery, append-only event journal, and REST/SSE streaming endpoints.

### Key Capabilities Implemented:
1. **PostgreSQL Durable Queue Engine (ADR-002, Spec Section 7, Section 13):**
   - Implemented transactional `SELECT ... FOR UPDATE SKIP LOCKED` atomic job claiming logic.
   - Eliminated external Redis/BullMQ queue dependencies, strictly upholding the "Postgres is Truth, Redis is Cache" architectural invariant.
   - Priority-based scheduling where priority `1` (highest) executes before `5` (normal) and `10` (low).
2. **Worker Leases, Heartbeats & Stale Lease Recovery:**
   - Worker leases expire after configurable duration (default 60s); active workers periodically renew leases via heartbeats.
   - Stale leases from crashed or timed-out workers are automatically detected and reclaimed on worker startup and on every poll loop without job loss or duplicate side-effects.
3. **Exponential Backoff Retries with Randomized Jitter:**
   - Transient failures trigger exponential backoff retry scheduling: `min(60s, 2^attempt * 2s) + jitter`.
   - Bounded retries up to `maxAttempts` (default 3); transitions to terminal `failed` state with detailed error message once exceeded.
4. **Append-Only Event Journal (`job_events`):**
   - Strictly monotonic sequence numbering (`1, 2, 3...`) per job.
   - Records state transitions: `job.enqueued`, `job.claimed`, `job.heartbeat`, `job.progress`, `job.retried`, `job.failed`, `job.lease_recovered`, `job.cancelled`, `job.completed`.
5. **Execution Profile Duality (Profile H vs Profile L):**
   - **Profile H (`hosted_fixture`, `WORKER_ENABLED=false`):** Synchronously advances bounded fixture jobs within the request deadline; worker daemon is truthfully disabled to adhere to free-tier hosting limits without misleading background claims.
   - **Profile L (`local_compose`, `WORKER_ENABLED=true`):** Standalone asynchronous worker process continuously polling PostgreSQL with graceful `SIGTERM` / `SIGINT` drain.
6. **Role-Based Authorization & Idempotency Safeguards:**
   - `POST /api/v1/jobs` and `POST /api/v1/jobs/:id/cancel` require `admin` or `operator` roles; `viewer` role is rejected with HTTP 403 Forbidden.
   - Idempotency key tracking prevents duplicate job enqueuing for identical requests.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

Shylesh Kumar can import the following typed contracts from `@sentinelops/contracts`:

```typescript
import type {
  JobRecord,
  JobType,
  JobStatus,
  JobEventRecord,
  JobEventType,
  EnqueueJobDto,
  CancelJobDto,
  ClaimJobDto,
  HeartbeatJobDto,
  CompleteJobDto,
  FailJobDto,
  JobFilterQueryDto,
} from '@sentinelops/contracts';
```

### Type Signatures:
- **`JobType`**: `'investigation' | 'telemetry_digest' | 'remediation_simulation' | 'report_generation' | 'verification' | 'demo_scenario'`
- **`JobStatus`**: `'queued' | 'claimed' | 'running' | 'completed' | 'failed' | 'cancelled'`
- **`JobRecord`**:
  ```typescript
  export interface JobRecord {
    id: string; // UUID v4
    type: JobType;
    status: JobStatus;
    payload: Record<string, unknown>;
    result?: Record<string, unknown>;
    errorMessage?: string;
    attempts: number;
    maxAttempts: number;
    priority: number;
    lockedBy?: string;
    lockedAt?: string; // ISO-8601 UTC
    leaseExpiresAt?: string; // ISO-8601 UTC
    scheduledFor: string; // ISO-8601 UTC
    idempotencyKey?: string;
    incidentId?: string;
    createdAt: string; // ISO-8601 UTC
    updatedAt: string; // ISO-8601 UTC
    completedAt?: string; // ISO-8601 UTC
    isFixture?: boolean;
  }
  ```
- **`JobEventRecord`**:
  ```typescript
  export interface JobEventRecord {
    id: string;
    jobId: string;
    sequenceNumber: number;
    eventType: JobEventType;
    payload: Record<string, unknown>;
    createdAt: string;
  }
  ```

---

## 3. REST & Streaming API Endpoints Reference

| Method | Endpoint | Authorization | Description |
|---|---|---|---|
| `GET` | `/api/v1/jobs` | Viewer, Operator, Admin | Query background jobs with filtering (`status`, `type`, `incidentId`, `limit`). |
| `POST` | `/api/v1/jobs` | Operator, Admin | Enqueue a durable job. Supports optional `Idempotency-Key` header. |
| `GET` | `/api/v1/jobs/:id` | Viewer, Operator, Admin | Retrieve status, attempt count, result, or error of a specific job. |
| `POST` | `/api/v1/jobs/:id/cancel` | Operator, Admin | Gracefully cancel a pending or active job with a cancellation reason. |
| `GET` | `/api/v1/jobs/:id/events` | Viewer, Operator, Admin | Retrieve the full chronological event journal for the job. |
| `GET` | `/api/v1/jobs/:id/stream` | Viewer, Operator, Admin | Real-time SSE stream (`text/event-stream`) with 15s heartbeats. |

---

## 4. Frontend Integration Guidance for Shylesh Kumar

1. **Job Progress & Status Visuals:**
   - Display state badges corresponding to `JobStatus`:
     - `queued`: Amber / Pending icon
     - `claimed` / `running`: Blue pulsing / Spinner icon
     - `completed`: Green checkmark
     - `failed`: Red error icon with `errorMessage` tooltip
     - `cancelled`: Slate gray / Blocked icon
2. **Event-Driven Streaming & Polling Fallback:**
   - Consume `GET /api/v1/jobs/:id/stream` using standard `EventSource` or `fetch + ReadableStream`.
   - On connection interruption (common during hosted cold starts), smoothly fall back to polling `GET /api/v1/jobs/:id` every 3 seconds without clearing displayed progress.
3. **Profile H Transparency (Hosted Portfolio):**
   - When running on hosted demo (`DEMO_EXECUTION_PROFILE=hosted_fixture`), display truthful badge `"Hosted Fixture Mode (Synchronous Execution)"`.
   - Do not claim an asynchronous background worker is active when on Profile H.
4. **Cancellation Action:**
   - Enable "Cancel Run" button for Operator/Admin roles; hide or disable for Viewer.
   - When clicked, dispatch `POST /api/v1/jobs/:id/cancel` and display immediate UI confirmation.

---

## 5. Verification Evidence

- **Automated Test Suite:** `node --test tests/durable-job-queue-verification.test.mjs` (10 suites, 18 passing tests, 0 failures).
- **Monorepo Suite:** `node --test tests/*.test.mjs` (114 suites, 298 passing tests, 0 failures).
- **Build Cleanliness:** `pnpm build` verified 13 workspace projects + Next.js 15 App Router production build succeeded with 0 errors.
- **Security Audit:** Zero exposed secrets, API keys, or private tokens across tracked files.


---

## 6. Frontend Deliverables & Joint Acceptance (Shylesh Kumar)

### Delivered Components & Views:
1. **JobStatusBadge (`apps/web/components/jobs/JobStatusBadge.tsx`):**
   - Distinct styles for all 6 job states: `queued`, `claimed`, `running`, `completed`, `failed`, `cancelled`.
   - Truthful execution mode pill: `Hosted Fixture` badge under Profile H.
2. **JobProgressStepper (`apps/web/components/jobs/JobProgressStepper.tsx`):**
   - 4-stage execution track: Enqueued -> Claimed -> Processing -> Finished.
   - Dynamic attempt counters (`attempts/maxAttempts`), priority badge, worker lock identifier, and accessible ARIA live region.
3. **JobEventsTimeline (`apps/web/components/jobs/JobEventsTimeline.tsx`):**
   - Chronological event journal with monotonic sequence numbers, formatted UTC timestamps, and expandable payload inspection.
   - Live connection state indicators: `Connected (SSE)` (emerald pulse) or `Polling (3s Fallback)` (amber).
4. **JobCancelModal (`apps/web/components/jobs/JobCancelModal.tsx`):**
   - Accessible confirmation modal dialog with focus trapping, Escape key handler, and cancellation reason input.
   - Gated permissions: Viewer role sees disabled banner explaining read-only demo mode; Operator and Admin can confirm.
5. **JobConsole Container (`apps/web/components/jobs/JobConsole.tsx`):**
   - Seamless integration of stepper, timeline, status badges, cancel button, and refresh button.
   - Live SSE stream with automatic 3-second polling fallback on connection closure.
6. **Queue Dashboard Page (`apps/web/app/jobs/page.tsx`):**
   - Top KPI metrics strip (Total, Queued, Active, Completed, Failed/Cancelled).
   - Filter selectors by status and type.
   - Split-view layout with selectable job list and live monitoring console.
   - Integrated Queue navigation link in `Navbar.tsx`.
7. **Offline Fixtures & ApiClient (`apps/web/lib/job-fixtures.ts`, `api-client.ts`):**
   - Typed helper methods `getJobs()`, `getJob()`, `getJobEvents()`, `cancelJob()`, `enqueueJob()`.
   - Fallback fixtures ensuring complete offline demonstration resilience.

### Joint Verification Results:
- **Frontend Verification Suite:** `node --test tests/frontend-durable-jobs-verification.test.mjs` (8 suites, 10 passing tests, 0 failures).
- **Backend Verification Suite:** `node --test tests/durable-job-queue-verification.test.mjs` (10 suites, 18 passing tests, 0 failures).
- **Monorepo Baseline:** `node --test tests/*.test.mjs` (**308 passing tests across 122 test suites** with zero failures).
- **Next.js Production Build:** `pnpm --filter @sentinelops/web build` (8 static and dynamic routes compiled cleanly).
- **Zero Secrets Scan:** 280 source files verified with zero exposed credentials.
