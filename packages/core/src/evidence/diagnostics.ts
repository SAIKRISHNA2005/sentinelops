/**
 * SentinelOps Deterministic Diagnostics Engine (Rule-Based, Non-AI)
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec §6 Feature 5, Task 7
 */

import type {
  DeterministicDiagnosticFinding,
  EvidenceItem,
  GroupedErrorEvidence,
  DeploymentEvidence,
} from '../../../contracts/src/evidence.ts';

export interface DiagnosticsContext {
  serviceName: string;
  errorRatePoints?: { timestamp: string; value: number }[];
  latencyPoints?: { timestamp: string; value: number }[];
  dependencyFailureRatePoints?: { timestamp: string; value: number }[];
  groupedErrors?: GroupedErrorEvidence[];
  deployments?: DeploymentEvidence[];
  evidenceItems?: EvidenceItem[];
  incidentStartTime: string;
}

/**
 * Runs deterministic rule-based evaluation producing diagnostic findings for the 5 scenarios.
 */
export function evaluateDeterministicDiagnostics(context: DiagnosticsContext): DeterministicDiagnosticFinding {
  const {
    serviceName,
    errorRatePoints = [],
    latencyPoints = [],
    dependencyFailureRatePoints = [],
    groupedErrors = [],
    deployments = [],
    evidenceItems = [],
    incidentStartTime,
  } = context;

  const incidentStart = new Date(incidentStartTime).getTime();
  const itemIds = evidenceItems.map((item) => item.id);
  const dataQualityFlags: string[] = [];

  // Check data quality flags
  if (errorRatePoints.length === 0) dataQualityFlags.push('MISSING_ERROR_METRICS');
  if (latencyPoints.length === 0) dataQualityFlags.push('MISSING_LATENCY_METRICS');
  if (groupedErrors.length === 0) dataQualityFlags.push('ZERO_ERROR_LOGS_FOUND');

  // Find peak error rate and peak latency
  const maxErrorRate = errorRatePoints.length > 0 ? Math.max(...errorRatePoints.map((p) => p.value)) : 0;
  const recentErrorRate = errorRatePoints.length > 0 ? errorRatePoints[errorRatePoints.length - 1].value : 0;
  const maxLatency = latencyPoints.length > 0 ? Math.max(...latencyPoints.map((p) => p.value)) : 0;
  const maxDepFailure = dependencyFailureRatePoints.length > 0 ? Math.max(...dependencyFailureRatePoints.map((p) => p.value)) : 0;

  // Check recent deployments
  const recentDeployments = deployments.filter((d) => {
    const depTime = new Date(d.deployedAt).getTime();
    const diffMinutes = (incidentStart - depTime) / (1000 * 60);
    return diffMinutes >= -15 && diffMinutes <= 60; // within 1 hour before or 15m after
  });

  // Check for DB Pool exhaustion signatures in error messages
  const hasDbPoolSignature = groupedErrors.some(
    (e) =>
      e.normalizedMessage.includes('pool') ||
      e.normalizedMessage.includes('connection') ||
      e.normalizedMessage.includes('timeout') ||
      e.errorType.toLowerCase().includes('pool')
  );

  // Scenario 1: Error Spike After Deployment
  if (recentDeployments.length > 0 && maxErrorRate >= 5.0) {
    const latestDep = recentDeployments[0];
    return {
      scenario: 'error_spike_after_deployment',
      title: 'Elevated Error Rate Correlated with Recent Deployment',
      summary: `Service "${serviceName}" encountered an error rate spike reaching ${maxErrorRate.toFixed(1)}% shortly following deployment ${latestDep.version} (${latestDep.commitSha.slice(0, 7)}).`,
      suspectedCause: `Deployment ${latestDep.version} introduced breaking changes or regression in ${serviceName}.`,
      recommendedAction: `Evaluate roll-back of deployment ${latestDep.version} to restore service stability.`,
      confidence: 0.92,
      evidenceItemIds: itemIds,
      dataQualityFlags,
    };
  }

  // Scenario 2: Downstream Dependency Failure
  if (maxDepFailure >= 10.0 || (maxLatency > 2000 && maxDepFailure > 0)) {
    return {
      scenario: 'downstream_dependency_failure',
      title: 'Downstream Service Dependency Latency/Failure Spike',
      summary: `High dependency failure rate (${maxDepFailure.toFixed(1)}%) and latency (${maxLatency.toFixed(0)}ms) detected in downstream calls.`,
      suspectedCause: `Upstream service ${serviceName} is degraded due to downstream dependency timeouts or 5xx responses.`,
      recommendedAction: 'Engage downstream dependency on-call engineers and inspect circuit breaker trip thresholds.',
      confidence: 0.88,
      evidenceItemIds: itemIds,
      dataQualityFlags,
    };
  }

  // Scenario 3: Database Pool Exhaustion
  if (hasDbPoolSignature || (maxLatency > 3000 && maxErrorRate > 2.0)) {
    return {
      scenario: 'database_pool_exhaustion',
      title: 'Database Connection Pool Starvation Detected',
      summary: `Database queries experiencing connection timeouts with pool exhaustion signatures present in application logs.`,
      suspectedCause: 'Excessive open transactions or insufficient pool connection limit under elevated concurrency.',
      recommendedAction: 'Verify active database connections, inspect long-running queries, and review pool configuration.',
      confidence: 0.85,
      evidenceItemIds: itemIds,
      dataQualityFlags,
    };
  }

  // Scenario 4: Transient Burst Recovery
  if (maxErrorRate >= 5.0 && recentErrorRate < 1.0) {
    return {
      scenario: 'transient_burst_recovery',
      title: 'Transient Traffic/Error Burst (Recovered to Baseline)',
      summary: `A temporary error burst occurred reaching ${maxErrorRate.toFixed(1)}%, but metrics have returned to normal baseline (<1.0%).`,
      suspectedCause: 'Transient network blip, micro-burst in traffic, or self-recovering pod restart.',
      recommendedAction: 'Continue monitoring for recurring oscillations; no immediate rollback required.',
      confidence: 0.79,
      evidenceItemIds: itemIds,
      dataQualityFlags,
    };
  }

  // Scenario 5: Insufficient Evidence
  return {
    scenario: 'insufficient_evidence',
    title: 'Insufficient Evidence for Definitive Automated Diagnosis',
    summary: 'Available telemetry, logs, and deployment signals show flat metrics or insufficient anomaly density.',
    suspectedCause: 'Anomalies may be localized, client-side, or uncaptured by currently active scraping targets.',
    recommendedAction: 'Inspect raw application logs, widen the investigation time window, or check synthetic monitors.',
    confidence: 0.45,
    evidenceItemIds: itemIds,
    dataQualityFlags: [...dataQualityFlags, 'INSUFFICIENT_ANOMALY_DENSITY'],
  };
}

