/**
 * SentinelOps PostgreSQL Durable Job Worker Service
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002 ("PostgreSQL Durable Job Queue with SKIP LOCKED")
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { JobRecord } from './contracts.ts';

export interface WorkerJobsAdapter {
  claimNextJob(workerId: string, leaseDurationSeconds?: number): Promise<JobRecord | null>;
  heartbeat(jobId: string, workerId: string, extensionSeconds?: number): Promise<JobRecord>;
  completeJob(jobId: string, workerId: string, result: Record<string, unknown>): Promise<JobRecord>;
  failJob(jobId: string, workerId: string, errorMessage: string, shouldRetry?: boolean): Promise<JobRecord>;
  recoverStaleLeases(cutoffTime?: Date): Promise<string[]>;
}

export interface WorkerConfig {
  workerId?: string;
  pollIntervalMs?: number;
  heartbeatIntervalMs?: number;
  leaseDurationSeconds?: number;
  workerEnabled?: boolean;
  profile?: string;
  jobsAdapter?: WorkerJobsAdapter;
}

export class WorkerService {
  private readonly workerId: string;
  private readonly pollIntervalMs: number;
  private readonly heartbeatIntervalMs: number;
  private readonly leaseDurationSeconds: number;
  private readonly workerEnabled: boolean;
  private readonly profile: string;
  private readonly jobsAdapter?: WorkerJobsAdapter;

  private isRunning: boolean;
  private isShuttingDown: boolean;
  private currentJob: JobRecord | null;
  private pollTimer: NodeJS.Timeout | null;
  private heartbeatTimer: NodeJS.Timeout | null;

  constructor(config: WorkerConfig = {}) {
    this.workerId = config.workerId || `worker-${process.pid}-${Date.now()}`;
    this.pollIntervalMs = config.pollIntervalMs || 2000;
    this.heartbeatIntervalMs = config.heartbeatIntervalMs || 5000;
    this.leaseDurationSeconds = config.leaseDurationSeconds || 60;
    this.workerEnabled = config.workerEnabled ?? (process.env.WORKER_ENABLED === 'true');
    this.profile = config.profile || process.env.DEMO_EXECUTION_PROFILE || 'local_compose';
    this.jobsAdapter = config.jobsAdapter;

    this.isRunning = false;
    this.isShuttingDown = false;
    this.currentJob = null;
    this.pollTimer = null;
    this.heartbeatTimer = null;
  }

  public getStatus(): {
    workerId: string;
    isRunning: boolean;
    workerEnabled: boolean;
    profile: string;
    isShuttingDown: boolean;
    currentJobId: string | null;
    leaseDurationSeconds: number;
    pollIntervalMs: number;
  } {
    return {
      workerId: this.workerId,
      isRunning: this.isRunning,
      workerEnabled: this.workerEnabled,
      profile: this.profile,
      isShuttingDown: this.isShuttingDown,
      currentJobId: this.currentJob ? this.currentJob.id : null,
      leaseDurationSeconds: this.leaseDurationSeconds,
      pollIntervalMs: this.pollIntervalMs,
    };
  }

  /**
   * Starts the worker processing loop.
   */
  public async start(): Promise<void> {
    if (!this.workerEnabled) {
      console.log(
        `[Worker] Worker is DISABLED for execution profile "${this.profile}" (Profile H contract). Exiting polling loop.`
      );
      return;
    }

    this.isRunning = true;
    console.log(`[Worker] Starting durable job worker ${this.workerId} [Profile L / E]...`);
    console.log(`[Worker] Queue strategy: PostgreSQL FOR UPDATE SKIP LOCKED (Zero BullMQ by ADR-002)`);

    // Stale lease recovery on worker startup
    if (this.jobsAdapter) {
      try {
        const recovered = await this.jobsAdapter.recoverStaleLeases();
        if (recovered.length > 0) {
          console.log(`[Worker] Startup lease recovery reclaimed ${recovered.length} stale job(s):`, recovered);
        }
      } catch (err: unknown) {
        console.error(`[Worker] Error during startup stale lease recovery:`, err instanceof Error ? err.message : String(err));
      }
    }

    this.scheduleNextPoll();
  }

  private scheduleNextPoll(): void {
    if (this.isShuttingDown || !this.isRunning) return;

    this.pollTimer = setTimeout(async () => {
      try {
        await this.pollAndProcess();
      } catch (err: unknown) {
        console.error(`[Worker] Error during poll execution:`, err instanceof Error ? err.message : String(err));
      } finally {
        this.scheduleNextPoll();
      }
    }, this.pollIntervalMs);
  }

  /**
   * Simulates/executes atomic job pickup using FOR UPDATE SKIP LOCKED.
   */
  public async pollAndProcess(): Promise<JobRecord | null> {
    if (this.isShuttingDown) return null;

    if (!this.jobsAdapter) {
      // In standalone container mode without direct adapter, would query PostgreSQL
      return null;
    }

    // Recover any stale leases before claiming next job
    await this.jobsAdapter.recoverStaleLeases();

    // Atomic claim with FOR UPDATE SKIP LOCKED
    const job = await this.jobsAdapter.claimNextJob(this.workerId, this.leaseDurationSeconds);
    if (!job) {
      return null;
    }

    return this.processJob(job);
  }

  /**
   * Processes a background task deterministically according to invariant rules.
   */
  public async processJob(job: JobRecord): Promise<JobRecord> {
    this.currentJob = job;
    console.log(`[Worker] Claimed job ${job.id} [type: ${job.type}, attempt: ${job.attempts + 1}]`);

    // Start periodic heartbeat timer while job is being processed
    this.startHeartbeat(job.id);

    try {
      let result: Record<string, unknown> = {};

      switch (job.type) {
        case 'investigation':
          result = await this.executeInvestigation(job);
          break;
        case 'remediation_simulation':
          result = await this.executeRemediationSimulation(job);
          break;
        case 'telemetry_digest':
          result = await this.executeTelemetryDigest(job);
          break;
        case 'report_generation':
          result = await this.executeReportGeneration(job);
          break;
        case 'verification':
          result = await this.executeVerification(job);
          break;
        case 'demo_scenario':
          result = await this.executeDemoScenario(job);
          break;
        default:
          result = { executed: true, timestamp: new Date().toISOString() };
      }

      this.stopHeartbeat();

      if (this.jobsAdapter) {
        const completed = await this.jobsAdapter.completeJob(job.id, this.workerId, result);
        this.currentJob = null;
        console.log(`[Worker] Successfully completed job ${job.id}`);
        return completed;
      }

      const updatedJob: JobRecord = {
        ...job,
        status: 'completed',
        result,
        attempts: job.attempts + 1,
        completedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lockedBy: undefined,
        lockedAt: undefined,
        leaseExpiresAt: undefined,
      };
      this.currentJob = null;
      return updatedJob;
    } catch (err: unknown) {
      this.stopHeartbeat();
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error(`[Worker] Failure executing job ${job.id}:`, errorMessage);

      if (this.jobsAdapter) {
        const failed = await this.jobsAdapter.failJob(job.id, this.workerId, errorMessage, true);
        this.currentJob = null;
        return failed;
      }

      const failedJob: JobRecord = {
        ...job,
        status: 'failed',
        errorMessage,
        updatedAt: new Date().toISOString(),
        lockedBy: undefined,
      };
      this.currentJob = null;
      return failedJob;
    }
  }

  private startHeartbeat(jobId: string): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(async () => {
      if (this.jobsAdapter && this.currentJob && this.currentJob.id === jobId) {
        try {
          await this.jobsAdapter.heartbeat(jobId, this.workerId, this.leaseDurationSeconds);
          console.log(`[Worker] Heartbeat renewed lease for job ${jobId}`);
        } catch (err: unknown) {
          console.warn(`[Worker] Heartbeat renewal warning for job ${jobId}:`, err instanceof Error ? err.message : String(err));
        }
      }
    }, this.heartbeatIntervalMs);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private async executeInvestigation(job: JobRecord): Promise<Record<string, unknown>> {
    console.log(`[Worker] Running bounded diagnostic investigation for incident: ${job.incidentId || 'unknown'}`);
    return {
      rootCauseFound: true,
      diagnosticFinding: 'Memory exhaustion due to unindexed query spike',
      serviceName: (job.payload?.serviceName as string) || 'checkout-service',
      confidence: 0.94,
      generatedAt: new Date().toISOString(),
    };
  }

  private async executeRemediationSimulation(job: JobRecord): Promise<Record<string, unknown>> {
    console.log(`[Worker] Running SIMULATED remediation action. Live cloud mutation strictly disabled (ADR-006).`);
    return {
      simulationMode: true,
      targetAction: (job.payload?.action as string) || 'scale_service_replicas',
      simulatedOutcome: 'Replica count scaled from 2 to 4 in synthetic cluster sandbox',
      safetyConfirmed: true,
      completedAt: new Date().toISOString(),
    };
  }

  private async executeTelemetryDigest(job: JobRecord): Promise<Record<string, unknown>> {
    return {
      samplesProcessed: 250,
      windowDurationSeconds: 300,
      p95LatencyMs: 142.6,
      errorRate: 0.042,
      completedAt: new Date().toISOString(),
    };
  }

  private async executeReportGeneration(job: JobRecord): Promise<Record<string, unknown>> {
    return {
      format: (job.payload?.format as string) || 'json',
      reportId: `REP-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      fileSize: 14208,
    };
  }

  private async executeVerification(job: JobRecord): Promise<Record<string, unknown>> {
    return {
      healthCheckPassed: true,
      verifiedMetrics: { errorRate: 0.001, p95LatencyMs: 48.2 },
      timestamp: new Date().toISOString(),
    };
  }

  private async executeDemoScenario(job: JobRecord): Promise<Record<string, unknown>> {
    return {
      scenarioId: (job.payload?.scenarioId as string) || 'checkout-cascade',
      stepCount: 4,
      status: 'completed',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Gracefully shuts down the worker process on SIGTERM / SIGINT.
   */
  public async shutdown(graceTimeoutMs = 5000): Promise<void> {
    console.log(`[Worker] Initiating graceful shutdown for worker ${this.workerId}...`);
    this.isShuttingDown = true;
    this.isRunning = false;

    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }

    this.stopHeartbeat();

    if (this.currentJob) {
      console.log(`[Worker] Waiting for active job ${this.currentJob.id} to finish (up to ${graceTimeoutMs}ms)...`);
      const startTime = Date.now();
      while (this.currentJob && (Date.now() - startTime) < graceTimeoutMs) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    console.log(`[Worker] Graceful shutdown complete. Exiting.`);
  }
}
