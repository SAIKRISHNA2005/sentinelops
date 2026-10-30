/**
 * SentinelOps Evidence Correlation & Source Lookup Controller
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec §6 Feature 5, §14, §15, Appendix E.3, E.4, F.2, F.3, N.1
 */

import { EvidenceCorrelationService } from './evidence-correlation.service.ts';
import { GitHubSourceLookupService } from './github-source-lookup.service.ts';
import { FixtureEvidenceSource } from './fixture-evidence-source.service.ts';
import { LiveEvidenceSource } from './live-evidence-source.service.ts';
import type { EvidenceSource } from './evidence-source.interface.ts';
import type {
  BoundedMetricQuery,
  BoundedLogQuery,
  BoundedSourceQuery,
  MetricType,
  MetricWindow,
} from '../../../../packages/contracts/src/evidence.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export class EvidenceController {
  private correlationService: EvidenceCorrelationService;
  private sourceLookup: GitHubSourceLookupService;
  private evidenceSource: EvidenceSource;

  constructor(
    correlationService?: EvidenceCorrelationService,
    sourceLookup: GitHubSourceLookupService = new GitHubSourceLookupService(),
    evidenceSource?: EvidenceSource
  ) {
    this.sourceLookup = sourceLookup;
    const mode = (process.env.EVIDENCE_SOURCE_MODE || 'fixture').toLowerCase();
    this.evidenceSource = evidenceSource || (mode === 'live' ? new LiveEvidenceSource(undefined, undefined, this.sourceLookup) : new FixtureEvidenceSource(this.sourceLookup));
    this.correlationService = correlationService || new EvidenceCorrelationService(this.evidenceSource, this.sourceLookup);
  }

  /**
   * POST /api/v1/incidents/:id/evidence-preview
   * Generates a preview of the correlated multi-signal evidence package.
   * RBAC: Responder or Admin only.
   */
  public async previewIncidentEvidence(
    incidentId: string,
    role: string = 'viewer',
    body: {
      serviceName?: string;
      environment?: 'production' | 'staging' | 'development';
      incidentStartTime?: string;
      incidentNumber?: string;
      timeWindowMinutesBefore?: number;
      timeWindowMinutesAfter?: number;
    } = {}
  ) {
    // 1. RBAC Check: Responder or Admin required
    if (role !== 'responder' && role !== 'admin') {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden',
        detail: 'Role "viewer" is not permitted to generate or preview incident evidence packages.',
      });
    }

    const serviceName = body.serviceName || 'checkout';
    const environment = body.environment || 'production';
    const incidentStartTime = body.incidentStartTime || new Date(Date.now() - 1000 * 60 * 20).toISOString();
    const incidentNumber = body.incidentNumber || 'INC-0001';

    return this.correlationService.correlateIncidentEvidence({
      incidentId,
      incidentNumber,
      serviceName,
      environment,
      incidentStartTime,
      timeWindowMinutesBefore: body.timeWindowMinutesBefore,
      timeWindowMinutesAfter: body.timeWindowMinutesAfter,
    });
  }

  /**
   * GET /api/v1/services/:id/metrics
   * Queries allowlisted bounded metrics.
   * RBAC: Viewer or higher.
   */
  public async getServiceMetrics(
    serviceId: string,
    query: {
      environment?: 'production' | 'staging' | 'development';
      metricType?: MetricType;
      window?: MetricWindow;
      startTime?: string;
      endTime?: string;
      stepSeconds?: string | number;
    } = {}
  ) {
    const environment = query.environment || 'production';
    const metricType = query.metricType || 'error_rate';
    const window = query.window || '5m';
    const now = Date.now();
    const endTime = query.endTime || new Date(now).toISOString();
    const startTime = query.startTime || new Date(now - 1000 * 60 * 30).toISOString();
    const stepSeconds = query.stepSeconds ? parseInt(String(query.stepSeconds), 10) : 60;

    const boundedQuery: BoundedMetricQuery = {
      service: serviceId,
      environment,
      metricType,
      window,
      startTime,
      endTime,
      stepSeconds,
    };

    return this.evidenceSource.getMetrics(boundedQuery);
  }

  /**
   * GET /api/v1/services/:id/logs
   * Queries fixed, length-limited bounded logs.
   * RBAC: Viewer or higher.
   */
  public async getServiceLogs(
    serviceId: string,
    query: {
      environment?: 'production' | 'staging' | 'development';
      level?: 'error' | 'warn' | 'info' | 'debug';
      textFilter?: string;
      startTime?: string;
      endTime?: string;
      limit?: string | number;
    } = {}
  ) {
    const environment = query.environment || 'production';
    const now = Date.now();
    const endTime = query.endTime || new Date(now).toISOString();
    const startTime = query.startTime || new Date(now - 1000 * 60 * 30).toISOString();
    const limit = query.limit ? parseInt(String(query.limit), 10) : 100;

    const boundedQuery: BoundedLogQuery = {
      service: serviceId,
      environment,
      level: query.level,
      textFilter: query.textFilter,
      startTime,
      endTime,
      limit,
    };

    return this.evidenceSource.getLogs(boundedQuery);
  }

  /**
   * GET /api/v1/evidence/source-lookup
   * Bounded, read-only exact-SHA code snippet resolution.
   * RBAC: Viewer or higher.
   */
  public async lookupSourceSnippet(query: {
    serviceName: string;
    commitSha: string;
    filePath: string;
    lineNumber: string | number;
    windowSize?: string | number;
  }) {
    if (!query.serviceName || !query.commitSha || !query.filePath || !query.lineNumber) {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Bad Request',
        detail: 'Query parameters serviceName, commitSha, filePath, and lineNumber are all required.',
      });
    }

    const lineNumber = parseInt(String(query.lineNumber), 10);
    const windowSize = query.windowSize ? parseInt(String(query.windowSize), 10) : 10;

    const boundedQuery: BoundedSourceQuery = {
      serviceName: query.serviceName,
      commitSha: query.commitSha,
      filePath: query.filePath,
      lineNumber,
      windowSize,
    };

    return this.sourceLookup.getSourceSnippet(boundedQuery);
  }
}
