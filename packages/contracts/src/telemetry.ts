/**
 * Telemetry & Observability Event Contracts
 * Traceability: Spec §5, §14, §15, ADR-004, ADR-005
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

