/**
 * Telemetry & Observability Event Contracts
 * Traceability: Spec §5, §14, §15, Appendix E.2, E.5, F.1, ADR-004, ADR-005
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { EnvironmentName } from './incidents.ts';

export type TelemetryEventType =
  | 'alert'
  | 'deployment'
  | 'metric_anomaly'
  | 'log_error'
  | 'trace_span';

export type TelemetrySource =
  | 'otel_collector'
  | 'prometheus'
  | 'loki'
  | 'synthetic_generator';

export interface TelemetryEvent {
  id: string; // UUID v4
  serviceId: string; // UUID v4
  serviceName: string;
  environment: EnvironmentName;
  eventType: TelemetryEventType;
  source: TelemetrySource;
  timestamp: string; // ISO-8601 UTC
  summary: string;
  payload: Record<string, unknown>;
  severity?: 'critical' | 'high' | 'medium' | 'low';
  isFixture: boolean; // Truthful fixture flag
}

export interface SourceMappingCandidate {
  commitHash: string;
  author: string;
  timestamp: string; // ISO-8601 UTC
  message: string;
  filesChanged: string[];
  diffSummary?: string;
  riskScore: number; // 0.0 (low) to 1.0 (high)
}

export interface MetricDataPoint {
  timestamp: string; // ISO-8601 UTC
  value: number;
}

export interface MetricSeries {
  metricName: string;
  serviceName: string;
  unit: string;
  points: MetricDataPoint[];
}

// ----------------------------------------------------
// Telemetry Ingestion Contracts (Spec Appendix E.5)
// ----------------------------------------------------

export type TelemetryLogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface TelemetryLogEntry {
  timestamp: string; // ISO-8601 UTC
  level: TelemetryLogLevel;
  service: string; // service slug (e.g., checkout-service)
  message: string;
  correlationId?: string;
  traceId?: string;
  spanId?: string;
  metadata?: Record<string, unknown>;
}

export interface IngestLogsDto {
  events: TelemetryLogEntry[];
}

export interface IngestLogsResponse {
  accepted: number;
  rejected: number;
  duplicate: number;
  errors?: string[];
}

// ----------------------------------------------------
// Alert Ingestion Contracts (Spec §14, Appendix E.6)
// ----------------------------------------------------

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface TelemetryAlertDto {
  source: string; // prometheus, cloudwatch, loki, or synthetic
  ruleName: string;
  deduplicationKey: string;
  serviceName: string;
  severity: AlertSeverity;
  summary: string;
  startedAt?: string; // ISO-8601 UTC
  endedAt?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
}

export interface IngestAlertResponse {
  accepted: number;
  action: 'linked' | 'created' | 'deduplicated';
  incidentId?: string;
  incidentNumber?: string;
  alertId?: string;
}

// ----------------------------------------------------
// Deployment Change Event Contracts
// ----------------------------------------------------

export type DeploymentStatus = 'started' | 'completed' | 'failed' | 'rolled_back';

export interface TelemetryDeploymentDto {
  serviceName: string;
  environment: EnvironmentName;
  version: string;
  commitSha: string;
  repositoryName: string;
  deployedBy?: string;
  status: DeploymentStatus;
  notes?: string;
  startedAt?: string; // ISO-8601 UTC
  completedAt?: string;
}

export interface IngestDeploymentResponse {
  id: string;
  serviceId: string;
  status: DeploymentStatus;
  linkedIncidentId?: string;
}

// ----------------------------------------------------
// GitHub App Webhook Integration Contracts
// ----------------------------------------------------

export type GitHubWebhookEvent =
  | 'push'
  | 'workflow_run'
  | 'deployment_status'
  | 'pull_request'
  | 'ping';

export interface GitHubWebhookResponse {
  received: boolean;
  deliveryId: string;
  event: string;
  status: 'processed' | 'ignored' | 'duplicate';
  summary?: string;
}
