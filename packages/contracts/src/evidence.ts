/**
 * SentinelOps Evidence Correlation, Bounded Queries & Source Lookup Contracts
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec §6 Feature 5, §14, §15, Appendix E.3, E.4, F.2, F.3, N.1
 */

export type EvidenceSourceMode = 'live' | 'fixture';

export type SourceUnavailableReason =
  | 'missing_mapping'
  | 'mismatched_commit'
  | 'revoked_installation'
  | 'missing_file'
  | 'frame_out_of_bounds'
  | 'provider_unavailable'
  | 'provider_timeout'
  | 'rate_limited'
  | 'profile_fixture_mode';

export interface SourceUnavailable {
  readonly status: 'unavailable';
  readonly reason: SourceUnavailableReason;
  readonly source: string;
  readonly message: string;
  readonly timestamp: string;
  readonly limitations?: string;
}

export type MetricType =
  | 'error_rate'
  | 'latency_p95'
  | 'request_rate'
  | 'dependency_failure_rate'
  | 'dependency_latency_p95'
  | 'queue_depth';

export type MetricWindow = '1m' | '5m' | '15m' | '1h';

export interface BoundedMetricQuery {
  service: string;
  environment: 'production' | 'staging' | 'development';
  metricType: MetricType;
  window: MetricWindow;
  startTime: string;
  endTime: string;
  stepSeconds?: number;
}

export interface MetricPoint {
  timestamp: string;
  value: number;
}

export interface EvidenceMetricSeries {
  service: string;
  environment: string;
  metricType: MetricType;
  window: MetricWindow;
  points: MetricPoint[];
  unit: string;
  source: 'prometheus' | 'fixture';
}

export type MetricSeries = EvidenceMetricSeries;

export interface BoundedLogQuery {
  service: string;
  environment: 'production' | 'staging' | 'development';
  level?: 'error' | 'warn' | 'info' | 'debug';
  textFilter?: string;
  startTime: string;
  endTime: string;
  limit?: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  service: string;
  environment: string;
  level: 'error' | 'warn' | 'info' | 'debug';
  message: string;
  errorType?: string;
  stackTrace?: string;
  traceId?: string;
  requestId?: string;
  signature?: string;
}

export interface BoundedDeploymentQuery {
  service: string;
  environment: 'production' | 'staging' | 'development';
  startTime: string;
  endTime: string;
}

export interface DeploymentEvidence {
  id: string;
  serviceName: string;
  environment: 'production' | 'staging' | 'development';
  version: string;
  commitSha: string;
  repositoryName: string;
  deployedBy: string;
  deployedAt: string;
  status: 'completed' | 'failed' | 'in_progress';
  notes?: string;
}

export interface BoundedSourceQuery {
  serviceName: string;
  commitSha: string;
  filePath: string;
  lineNumber: number;
  windowSize?: number;
}

export interface SourceSnippetLine {
  lineNumber: number;
  content: string;
  isTarget: boolean;
}

export interface SourceSnippet {
  repository: string;
  commitSha: string;
  filePath: string;
  targetLine: number;
  startLine: number;
  endLine: number;
  lines: SourceSnippetLine[];
  retrievedAt: string;
  source: 'github_api' | 'local_fixture';
  confidence: 'exact_sha' | 'high' | 'approximate';
}

export interface GroupedErrorEvidence {
  signature: string;
  errorType: string;
  normalizedMessage: string;
  service: string;
  count: number;
  firstSeen: string;
  lastSeen: string;
  sampleLogId: string;
}

export interface ScoreComponents {
  timeProximity: number;
  serviceRelationship: number;
  severity: number;
  signatureNovelty: number;
  finalScore: number;
}

export interface EvidenceItem {
  id: string;
  incidentId: string;
  source: 'metrics' | 'logs' | 'traces' | 'deployments' | 'github_source';
  title: string;
  summary: string;
  timestamp: string;
  signature?: string;
  score: number;
  scoreComponents: ScoreComponents;
  confidence: 'high' | 'medium' | 'low';
  correlationVsCausation: 'correlated' | 'coincidental' | 'suspected_trigger';
  correlationNotice?: string;
  payload: Record<string, unknown>;
}

export type DeterministicDiagnosticScenario =
  | 'error_spike_after_deployment'
  | 'downstream_dependency_failure'
  | 'database_pool_exhaustion'
  | 'transient_burst_recovery'
  | 'insufficient_evidence';

export interface DeterministicDiagnosticFinding {
  scenario: DeterministicDiagnosticScenario;
  title: string;
  summary: string;
  suspectedCause: string;
  recommendedAction: string;
  confidence: number;
  evidenceItemIds: string[];
  dataQualityFlags: string[];
}

export interface EvidencePackage {
  incidentId: string;
  incidentNumber: string;
  serviceName: string;
  environment: string;
  timeWindow: {
    start: string;
    end: string;
  };
  items: EvidenceItem[];
  sourceBreakdown: {
    metricsCount: number;
    logsCount: number;
    deploymentsCount: number;
    sourceSnippetsCount: number;
  };
  diagnosticFinding: DeterministicDiagnosticFinding;
  generatedAt: string;
}
