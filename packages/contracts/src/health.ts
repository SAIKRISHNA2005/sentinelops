/**
 * System Health & Execution Profile Contract
 * Traceability: Spec §4, §20, §24.10, v4.0 Binding Architecture
 */

export type ExecutionProfile = 'hosted_fixture' | 'local_compose' | 'ec2_proof';

export type ComponentHealthStatus = 'up' | 'down' | 'degraded' | 'unavailable';

export interface ComponentHealth {
  status: ComponentHealthStatus;
  latencyMs?: number;
  message?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded' | 'error';
  profile: ExecutionProfile;
  version: string;
  timestamp: string; // ISO-8601 UTC
  workerEnabled: boolean;
  components: {
    database: ComponentHealth;
    redis?: ComponentHealth;
    aiProvider?: ComponentHealth;
  };
}

