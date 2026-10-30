/**
 * SentinelOps Evidence Source Abstraction Interface
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Appendix N.1
 */

import type {
  BoundedMetricQuery,
  MetricSeries,
  BoundedLogQuery,
  LogEntry,
  BoundedDeploymentQuery,
  DeploymentEvidence,
  BoundedSourceQuery,
  SourceSnippet,
  SourceUnavailable,
} from '../../../../packages/contracts/src/evidence.ts';

export interface EvidenceSource {
  getMetrics(q: BoundedMetricQuery): Promise<MetricSeries | SourceUnavailable>;
  getLogs(q: BoundedLogQuery): Promise<LogEntry[] | SourceUnavailable>;
  getDeployments(q: BoundedDeploymentQuery): Promise<DeploymentEvidence[] | SourceUnavailable>;
  getSourceSnippet(q: BoundedSourceQuery): Promise<SourceSnippet | SourceUnavailable>;
}
