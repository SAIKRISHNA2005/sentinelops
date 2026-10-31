/**
 * Automated Verification Suite: Durable Background Jobs, Worker Leases, Retries & Job Status API
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002 ("PostgreSQL Durable Queue, Zero BullMQ")
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { JobsService } from '../services/api/src/jobs/jobs.service.ts';
import { JobsController } from '../services/api/src/jobs/jobs.controller.ts';
import { WorkerService } from '../services/worker/src/worker.service.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

describe('Suite 1: Durable Queue & Atomic Claiming Concurrency (SKIP LOCKED invariant)', () => {
  it('should claim jobs in strict priority order (1=highest before 5 before 10)', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    // Enqueue 3 jobs with varying priorities
    await jobsService.enqueue({
      type: 'investigation',
      priority: 10,
      payload: { test: 'low' },
    });
    await jobsService.enqueue({
      type: 'investigation',
      priority: 1,
      payload: { test: 'high' },
    });
    await jobsService.enqueue({
      type: 'investigation',
      priority: 5,
      payload: { test: 'medium' },
    });

    const claimedFirst = await jobsService.claimNextJob('worker-a');
    assert.ok(claimedFirst);
    assert.strictEqual(claimedFirst.priority, 1);

    const claimedSecond = await jobsService.claimNextJob('worker-a');
    assert.ok(claimedSecond);
    assert.strictEqual(claimedSecond.priority, 5);

    const claimedThird = await jobsService.claimNextJob('worker-a');
    assert.ok(claimedThird);
    assert.strictEqual(claimedThird.priority, 10);
  });

  it('should guarantee single winner concurrency among parallel claimers (no duplicate claim)', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    // Enqueue 5 jobs
    const jobIds = [];
    for (let i = 0; i < 5; i++) {
      const j = await jobsService.enqueue({
        type: 'investigation',
        priority: 5,
        payload: { index: i },
      });
      jobIds.push(j.id);
    }

    // 10 concurrent workers competing to claim jobs simultaneously
    const claimPromises = Array.from({ length: 10 }, (_, idx) =>
      jobsService.claimNextJob(`worker-${idx}`, 60)
    );

    const results = await Promise.all(claimPromises);
    const claimedJobs = results.filter((j) => j !== null);

    // Verify all claimed jobs have distinct IDs (no worker claimed the same job)
    const claimedIds = claimedJobs.map((j) => j.id);
    const uniqueIds = new Set(claimedIds);
    assert.strictEqual(claimedIds.length, uniqueIds.size, 'No duplicate jobs claimed');
    assert.strictEqual(claimedJobs.length, 5, 'Exactly 5 queued jobs must be claimed');
  });
});

describe('Suite 2: Worker Lease Expiration & Stale Lease Recovery', () => {
  it('should reclaim expired leases on worker crash without job loss', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'telemetry_digest',
      priority: 2,
      payload: { service: 'checkout-service' },
    });

    // Worker A claims job with short lease of 10 seconds
    const claimed = await jobsService.claimNextJob('worker-crashed', 10);
    assert.ok(claimed);
    assert.strictEqual(claimed.status, 'claimed');
    assert.strictEqual(claimed.lockedBy, 'worker-crashed');

    // Time advances past lease expiration (15 seconds into future)
    const futureTime = new Date(Date.now() + 15000);
    const recoveredIds = await jobsService.recoverStaleLeases(futureTime);

    assert.ok(recoveredIds.includes(claimed.id), 'Expired job lease must be reclaimed');

    const jobAfterRecovery = await jobsService.getJobById(claimed.id);
    assert.strictEqual(jobAfterRecovery.status, 'queued');
    assert.strictEqual(jobAfterRecovery.lockedBy, undefined);
    assert.strictEqual(jobAfterRecovery.attempts, 1);

    // New worker B can now claim the recovered job
    const reclaimedByWorkerB = await jobsService.claimNextJob('worker-survivor', 60);
    assert.ok(reclaimedByWorkerB);
    assert.strictEqual(reclaimedByWorkerB.id, claimed.id);
    assert.strictEqual(reclaimedByWorkerB.lockedBy, 'worker-survivor');
  });

  it('should mark job failed if lease expires after maxAttempts exceeded', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'report_generation',
      priority: 3,
      payload: { format: 'json' },
    });

    // Simulate 2 previous attempts
    const rawJob = await jobsService.getJobById(job.id);
    rawJob.attempts = 2;

    // Worker claims and crashes
    await jobsService.claimNextJob('worker-doomed', 5);

    // Recovery runs past expiration
    const futureTime = new Date(Date.now() + 10000);
    await jobsService.recoverStaleLeases(futureTime);

    const finalJob = await jobsService.getJobById(job.id);
    assert.strictEqual(finalJob.status, 'failed');
    assert.strictEqual(finalJob.attempts, 3);
    assert.match(finalJob.errorMessage || '', /maximum attempts/i);
  });
});

describe('Suite 3: Worker Heartbeat Lease Extension', () => {
  it('should extend lease expiration when active worker sends heartbeat', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'investigation',
      priority: 1,
      payload: { incident: 'INC-0001' },
    });

    const claimed = await jobsService.claimNextJob('worker-heartbeat', 30);
    assert.ok(claimed);
    assert.ok(claimed.leaseExpiresAt);
    const initialExpiry = new Date(claimed.leaseExpiresAt).getTime();

    // Heartbeat sent extending lease by 90 seconds
    const updated = await jobsService.heartbeat(claimed.id, 'worker-heartbeat', 90);
    assert.ok(updated.leaseExpiresAt);
    const newExpiry = new Date(updated.leaseExpiresAt).getTime();

    assert.ok(newExpiry > initialExpiry, 'Lease expiration must be extended');
  });

  it('should reject heartbeat if sent by unauthorized or mismatched worker', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'investigation',
      priority: 1,
      payload: { incident: 'INC-0001' },
    });

    const claimed = await jobsService.claimNextJob('worker-real', 60);
    assert.ok(claimed);

    await assert.rejects(
      async () => {
        await jobsService.heartbeat(claimed.id, 'worker-imposter', 60);
      },
      (err) => {
        assert.match(JSON.stringify(err), /does not hold active lease/i);
        return true;
      }
    );
  });
});

describe('Suite 4: Exponential Backoff Retries with Jitter', () => {
  it('should calculate exponential backoff on retryable error', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'remediation_simulation',
      priority: 2,
      payload: { action: 'restart' },
    });

    const claimed = await jobsService.claimNextJob('worker-retry', 60);
    assert.ok(claimed);

    const beforeFail = Date.now();
    const retriedJob = await jobsService.failJob(claimed.id, 'worker-retry', 'Transient database timeout', true);

    assert.strictEqual(retriedJob.status, 'queued');
    assert.strictEqual(retriedJob.attempts, 1);
    assert.strictEqual(retriedJob.errorMessage, 'Transient database timeout');

    // Next scheduled time must be at least 2 seconds in the future
    const scheduledTime = new Date(retriedJob.scheduledFor).getTime();
    assert.ok(scheduledTime >= beforeFail + 2000, 'Backoff must schedule into future');
  });

  it('should transition to terminal failed status on reaching maxAttempts', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'investigation',
      priority: 1,
      payload: { incident: 'INC-0002' },
    });

    const rawJob = await jobsService.getJobById(job.id);
    rawJob.attempts = 2; // Last attempt

    const claimed = await jobsService.claimNextJob('worker-retry-last', 60);
    assert.ok(claimed);

    const failedJob = await jobsService.failJob(claimed.id, 'worker-retry-last', 'Fatal resource exhaustion', true);

    assert.strictEqual(failedJob.status, 'failed');
    assert.strictEqual(failedJob.attempts, 3);
    assert.strictEqual(failedJob.lockedBy, undefined);
  });
});

describe('Suite 5: Idempotent Job Enqueuing', () => {
  it('should return existing job when enqueued with identical idempotency key', async () => {
    const jobsService = new JobsService({ seedDefault: false });
    const idempotencyKey = 'idem-unique-key-12345';

    const job1 = await jobsService.enqueue({
      type: 'investigation',
      payload: { incidentId: 'INC-0001' },
      idempotencyKey,
    });

    const job2 = await jobsService.enqueue({
      type: 'investigation',
      payload: { incidentId: 'INC-0001' },
      idempotencyKey,
    });

    assert.strictEqual(job1.id, job2.id, 'Idempotent enqueues must return identical job');
    assert.strictEqual(job1.idempotencyKey, idempotencyKey);
  });
});

describe('Suite 6: Graceful Job Cancellation', () => {
  it('should cancel pending job and prevent worker claiming', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'demo_scenario',
      priority: 1,
      payload: { scenario: 'test' },
    });

    const cancelled = await jobsService.cancelJob(job.id, 'User manually cancelled run');
    assert.strictEqual(cancelled.status, 'cancelled');
    assert.strictEqual(cancelled.errorMessage, 'User manually cancelled run');

    // Worker claim must return null (no available queued jobs)
    const claim = await jobsService.claimNextJob('worker-cancel-test');
    assert.strictEqual(claim, null);
  });

  it('should reject cancellation of already completed jobs', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'telemetry_digest',
      priority: 1,
      payload: {},
    });

    await jobsService.claimNextJob('worker-c', 60);
    await jobsService.completeJob(job.id, 'worker-c', { ok: true });

    await assert.rejects(
      async () => {
        await jobsService.cancelJob(job.id, 'Attempt cancel after complete');
      },
      (err) => {
        assert.match(JSON.stringify(err), /Cannot cancel an already completed/i);
        return true;
      }
    );
  });
});

describe('Suite 7: Append-Only Event Journal Timeline', () => {
  it('should record strictly monotonic sequence numbers for job lifecycle events', async () => {
    const jobsService = new JobsService({ seedDefault: false });

    const job = await jobsService.enqueue({
      type: 'investigation',
      priority: 1,
      payload: { test: 'events' },
    });

    await jobsService.claimNextJob('worker-events', 60);
    await jobsService.heartbeat(job.id, 'worker-events', 60);
    jobsService.recordEvent(job.id, 'job.progress', { step: 'running_tools', percent: 60 });
    await jobsService.completeJob(job.id, 'worker-events', { rootCause: 'confirmed' });

    const events = await jobsService.getJobEvents(job.id);
    assert.ok(events.length >= 4);

    // Verify monotonic sequencing: 1, 2, 3, 4, 5...
    events.forEach((ev, idx) => {
      assert.strictEqual(ev.sequenceNumber, idx + 1);
      assert.strictEqual(ev.jobId, job.id);
      assert.ok(ev.createdAt.endsWith('Z'));
    });

    const eventTypes = events.map((e) => e.eventType);
    assert.ok(eventTypes.includes('job.enqueued'));
    assert.ok(eventTypes.includes('job.claimed'));
    assert.ok(eventTypes.includes('job.heartbeat'));
    assert.ok(eventTypes.includes('job.progress'));
    assert.ok(eventTypes.includes('job.completed'));
  });
});

describe('Suite 8: Profile H vs Profile L Worker Invariant Verification', () => {
  it('should truthfully disable worker loop in Profile H (hosted_fixture)', async () => {
    const worker = new WorkerService({
      workerEnabled: false,
      profile: 'hosted_fixture',
    });

    const status = worker.getStatus();
    assert.strictEqual(status.workerEnabled, false);
    assert.strictEqual(status.profile, 'hosted_fixture');
    assert.strictEqual(status.isRunning, false);

    // Calling start() in Profile H exits cleanly without running
    await worker.start();
    assert.strictEqual(worker.getStatus().isRunning, false);
  });

  it('should synchronously advance fixture jobs in Profile H when enqueued with isFixture: true', async () => {
    const hostedJobsService = new JobsService({
      workerEnabled: false,
      profile: 'hosted_fixture',
      seedDefault: false,
    });

    const job = await hostedJobsService.enqueue({
      type: 'investigation',
      payload: { incidentId: 'INC-0001' },
      isFixture: true,
    });

    assert.strictEqual(job.status, 'completed');
    assert.strictEqual(job.result.executionMode, 'synchronous_hosted_fixture');
  });

  it('should execute jobs deterministically with WorkerService adapter in Profile L', async () => {
    const jobsService = new JobsService({
      workerEnabled: true,
      profile: 'local_compose',
      seedDefault: false,
    });

    const worker = new WorkerService({
      workerEnabled: true,
      profile: 'local_compose',
      jobsAdapter: jobsService,
    });

    await jobsService.enqueue({
      type: 'remediation_simulation',
      priority: 1,
      payload: { action: 'scale_replicas' },
    });

    const processed = await worker.pollAndProcess();
    assert.ok(processed);
    assert.strictEqual(processed.status, 'completed');
    assert.ok(processed.result);
    assert.strictEqual(processed.result.simulationMode, true);

    await worker.shutdown(100);
  });
});

describe('Suite 9: Role-Based Authorization Security Checks', () => {
  it('should allow admin and operator roles to enqueue and cancel jobs', async () => {
    const controller = new JobsController(new JobsService({ seedDefault: false }));

    const enqueuedByOperator = await controller.enqueue(
      { type: 'investigation', payload: {}, isFixture: false },
      'operator'
    );
    assert.ok(enqueuedByOperator.id);

    const cancelledByAdmin = await controller.cancel(
      enqueuedByOperator.id,
      { reason: 'Admin override' },
      'admin'
    );
    assert.strictEqual(cancelledByAdmin.status, 'cancelled');
  });

  it('should reject viewer role from enqueuing or cancelling jobs (403 Forbidden)', async () => {
    const controller = new JobsController(new JobsService({ seedDefault: false }));

    await assert.rejects(
      async () => {
        await controller.enqueue({ type: 'investigation', payload: {} }, 'viewer');
      },
      (err) => {
        assert.strictEqual(err.status, 403);
        assert.match(err.detail, /not authorized/i);
        return true;
      }
    );
  });
});

describe('Suite 10: Zero Secrets & Clean Repository Audit', () => {
  it('should ensure zero API keys or credentials exist in tracked job files', () => {
    const filesToAudit = [
      'packages/contracts/src/jobs.ts',
      'services/api/src/jobs/jobs.service.ts',
      'services/api/src/jobs/jobs.controller.ts',
      'services/worker/src/worker.service.ts',
      'database/migrations/007_durable_job_queue_enhancements.sql',
    ];

    const secretPatterns = [
      /sk-[a-zA-Z0-9_-]{20,}/,
      /ghp_[a-zA-Z0-9]{30,}/,
      /eyJhbGciOi/,
      /password\s*[:=]\s*["'][^"']+["']/i,
    ];

    for (const relPath of filesToAudit) {
      const fullPath = path.join(rootDir, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.strictEqual(
          pattern.test(content),
          false,
          `Forbidden secret pattern found in ${relPath}`
        );
      }
    }
  });
});
