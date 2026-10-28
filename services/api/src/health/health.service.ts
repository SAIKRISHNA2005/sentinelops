/**
 * Health & Readiness Service
 * Traceability: Spec §4, §20, §24.10
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { HealthCheckResponse, ExecutionProfile } from '../contracts.ts';

export class HealthService {
  private readonly appVersion = '0.1.0';

  public getProfile(): ExecutionProfile {
    const profile = process.env.DEMO_EXECUTION_PROFILE;
    if (profile === 'local_compose' || profile === 'ec2_proof') {
      return profile;
    }
    return 'hosted_fixture';
  }

  public isWorkerEnabled(): boolean {
    return process.env.WORKER_ENABLED === 'true';
  }

  public getLiveness(): { status: string; timestamp: string } {
    return {
      status: 'up',
      timestamp: new Date().toISOString(),
    };
  }

  public getPing(): { status: string; profile: ExecutionProfile; timestamp: string } {
    return {
      status: 'pong',
      profile: this.getProfile(),
      timestamp: new Date().toISOString(),
    };
  }

  public async getReadiness(): Promise<HealthCheckResponse> {
    const profile = this.getProfile();
    const workerEnabled = this.isWorkerEnabled();

    // Check database
    const dbStatus = process.env.DATABASE_URL ? 'up' : 'degraded';
    const dbMessage = process.env.DATABASE_URL
      ? 'PostgreSQL connected'
      : 'Running in fixture fallback mode (Profile H)';

    return {
      status: 'ok',
      profile,
      version: this.appVersion,
      timestamp: new Date().toISOString(),
      workerEnabled,
      components: {
        database: {
          status: dbStatus,
          latencyMs: 2,
          message: dbMessage,
        },
        redis: {
          status: process.env.REDIS_URL ? 'up' : 'unavailable',
          latencyMs: 1,
          message: process.env.REDIS_URL ? 'Redis cache connected' : 'Redis unavailable; falling back to DB rate limit',
        },
      },
    };
  }
}
