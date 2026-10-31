/**
 * @sentinelops/contracts Entry Point
 */

export * from './api-error.ts';
export * from './health.ts';
export * from './incidents.ts';
export * from './scenarios.ts';
export * from './jobs.ts';
export * from './telemetry.ts';
export * from './audit.ts';
export * from './auth.ts';
export * from './permissions.ts';
export * from './investigation.ts';
export * from './runbooks.ts';
export * from './remediation.ts';
export * from './reports.ts';
export * from './cache.ts';
export * from './mcp.ts';
export {
  type EvidenceSourceMode,
  type SourceUnavailableReason,
  type SourceUnavailable,
  type MetricType,
  type MetricWindow,
  type BoundedMetricQuery,
  type MetricPoint,
  type EvidenceMetricSeries,
  type BoundedLogQuery,
  type LogEntry,
  type BoundedDeploymentQuery,
  type DeploymentEvidence,
  type BoundedSourceQuery,
  type SourceSnippetLine,
  type SourceSnippet,
  type GroupedErrorEvidence,
  type ScoreComponents,
  type EvidenceItem,
  type DeterministicDiagnosticScenario,
  type DeterministicDiagnosticFinding,
  type EvidencePackage,
} from './evidence.ts';

// Regex constants for invariant validation (Appendix Q.3)
export const INCIDENT_NUMBER_REGEX = /^INC-\d{4}$/;
export const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const ISO_8601_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
