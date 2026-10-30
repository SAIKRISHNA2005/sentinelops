/**
 * SentinelOps Fixture Evidence Source Implementation
 * Deterministic, reproducible evidence snapshots for hosted demo and testing (Appendix N.1).
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import crypto from 'node:crypto';
import type { EvidenceSource } from './evidence-source.interface.ts';
import { GitHubSourceLookupService } from './github-source-lookup.service.ts';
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
import { generateErrorSignature } from '../../../../packages/core/src/evidence/signature.ts';

export class FixtureEvidenceSource implements EvidenceSource {
  private sourceLookup: GitHubSourceLookupService;

  constructor(sourceLookup: GitHubSourceLookupService = new GitHubSourceLookupService()) {
    this.sourceLookup = sourceLookup;
  }

  public async getMetrics(q: BoundedMetricQuery): Promise<MetricSeries | SourceUnavailable> {
    const points = [];
    const startTime = new Date(q.startTime).getTime();
    const endTime = new Date(q.endTime).getTime();
    const stepMs = (q.stepSeconds || 60) * 1000;

    let baseValue = 0.5;
    if (q.metricType === 'latency_p95' || q.metricType === 'dependency_latency_p95') {
      baseValue = 180;
    }

    const midpoint = startTime + (endTime - startTime) * 0.5;

    for (let t = startTime; t <= endTime; t += stepMs) {
      const isPostMidpoint = t >= midpoint;
      let val = baseValue;

      if (q.metricType === 'error_rate' || q.metricType === 'dependency_failure_rate') {
        val = isPostMidpoint ? 8.4 + Math.sin(t) * 0.5 : 0.2 + Math.random() * 0.1;
      } else if (q.metricType === 'latency_p95' || q.metricType === 'dependency_latency_p95') {
        val = isPostMidpoint ? 2450 + Math.sin(t) * 120 : 180 + Math.random() * 15;
      } else if (q.metricType === 'request_rate') {
        val = 1450 + Math.sin(t / 10000) * 200;
      } else if (q.metricType === 'queue_depth') {
        val = isPostMidpoint ? 42 : 3;
      }

      points.push({
        timestamp: new Date(t).toISOString(),
        value: parseFloat(val.toFixed(2)),
      });
    }

    return {
      service: q.service,
      environment: q.environment,
      metricType: q.metricType,
      window: q.window,
      points,
      unit: q.metricType.includes('rate') ? '%' : q.metricType.includes('latency') ? 'ms' : 'count',
      source: 'fixture',
    };
  }

  public async getLogs(q: BoundedLogQuery): Promise<LogEntry[] | SourceUnavailable> {
    const errorType = 'ConnectionTimeoutError';
    const message = 'Connection pool exhausted while connecting to postgres.database.internal:5432 after 30000ms';
    const signature = generateErrorSignature(errorType, message);

    const logs: LogEntry[] = [
      {
        id: 'log-fix-0001',
        timestamp: new Date(new Date(q.startTime).getTime() + 10000).toISOString(),
        service: q.service,
        environment: q.environment,
        level: 'warn',
        message: 'High latency detected on downstream inventory service call: 1850ms',
        errorType: 'DownstreamTimeoutWarn',
        signature: generateErrorSignature('DownstreamTimeoutWarn', 'High latency detected on downstream inventory service call: 1850ms'),
        traceId: 'trace-4bf92f3577b34da6a3ce929d0e0e4736',
        requestId: 'req-8f72b21c',
      },
      {
        id: 'log-fix-0002',
        timestamp: new Date(new Date(q.startTime).getTime() + 25000).toISOString(),
        service: q.service,
        environment: q.environment,
        level: 'error',
        message,
        errorType,
        signature,
        stackTrace: `ConnectionTimeoutError: ${message}\n  at Pool.connect (/app/node_modules/pg-pool/index.js:42:11)\n  at CheckoutService.processOrder (/app/services/checkout.ts:88:24)`,
        traceId: 'trace-4bf92f3577b34da6a3ce929d0e0e4736',
        requestId: 'req-9c83a12b',
      },
      {
        id: 'log-fix-0003',
        timestamp: new Date(new Date(q.startTime).getTime() + 35000).toISOString(),
        service: q.service,
        environment: q.environment,
        level: 'error',
        message: 'Connection pool exhausted while connecting to postgres.database.internal:5432 after 30005ms',
        errorType,
        signature,
        stackTrace: `ConnectionTimeoutError: ${message}\n  at Pool.connect (/app/node_modules/pg-pool/index.js:42:11)\n  at CheckoutService.processOrder (/app/services/checkout.ts:88:24)`,
        traceId: 'trace-5cf12e4688c45eb7b4df030e1f1f5847',
        requestId: 'req-ad94b23c',
      },
    ];

    if (q.textFilter) {
      const filter = q.textFilter.toLowerCase();
      return logs.filter((l) => l.message.toLowerCase().includes(filter));
    }

    return logs.slice(0, q.limit || 100);
  }

  public async getDeployments(q: BoundedDeploymentQuery): Promise<DeploymentEvidence[] | SourceUnavailable> {
    const deploymentTimestamp = new Date(new Date(q.startTime).getTime() - 1000 * 60 * 12).toISOString(); // 12 min before incident window

    return [
      {
        id: 'dep-fix-001',
        serviceName: q.service,
        environment: q.environment,
        version: 'v1.4.2',
        commitSha: '9a50971f3b26c718a2879ef796db294e77218ac4',
        repositoryName: 'SAIKRISHNA2005/sentinelops',
        deployedBy: 'release-bot',
        deployedAt: deploymentTimestamp,
        status: 'completed',
        notes: 'Release v1.4.2: updated database connection pool timeouts and checkout retry handler',
      },
    ];
  }

  public async getSourceSnippet(q: BoundedSourceQuery): Promise<SourceSnippet | SourceUnavailable> {
    return this.sourceLookup.getSourceSnippet(q);
  }
}
