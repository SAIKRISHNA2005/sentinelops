/**
 * SentinelOps Multi-Signal Evidence Correlation Service
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec §6 Feature 5, Appendix F.2, F.3, N.1
 */

import crypto from 'node:crypto';
import type { EvidenceSource } from './evidence-source.interface.ts';
import { FixtureEvidenceSource } from './fixture-evidence-source.service.ts';
import { LiveEvidenceSource } from './live-evidence-source.service.ts';
import { GitHubSourceLookupService } from './github-source-lookup.service.ts';
import type {
  EvidencePackage,
  EvidenceItem,
  BoundedMetricQuery,
  BoundedLogQuery,
  BoundedDeploymentQuery,
  MetricSeries,
  LogEntry,
  DeploymentEvidence,
  SourceUnavailable,
} from '../../../../packages/contracts/src/evidence.ts';
import { groupErrorsBySignature } from '../../../../packages/core/src/evidence/signature.ts';
import { calculateCorrelationScore } from '../../../../packages/core/src/evidence/scoring.ts';
import { evaluateDeterministicDiagnostics } from '../../../../packages/core/src/evidence/diagnostics.ts';

export class EvidenceCorrelationService {
  private evidenceSource: EvidenceSource;
  private sourceLookup: GitHubSourceLookupService;

  constructor(
    evidenceSource?: EvidenceSource,
    sourceLookup: GitHubSourceLookupService = new GitHubSourceLookupService()
  ) {
    this.sourceLookup = sourceLookup;
    if (evidenceSource) {
      this.evidenceSource = evidenceSource;
    } else {
      const mode = (process.env.EVIDENCE_SOURCE_MODE || 'fixture').toLowerCase();
      this.evidenceSource = mode === 'live' ? new LiveEvidenceSource(undefined, undefined, this.sourceLookup) : new FixtureEvidenceSource(this.sourceLookup);
    }
  }

  /**
   * Correlates multi-signal telemetry, logs, deployments, and source snippets into an EvidencePackage.
   */
  public async correlateIncidentEvidence(params: {
    incidentId: string;
    incidentNumber: string;
    serviceName: string;
    environment: 'production' | 'staging' | 'development';
    incidentStartTime: string;
    timeWindowMinutesBefore?: number;
    timeWindowMinutesAfter?: number;
  }): Promise<EvidencePackage> {
    const {
      incidentId,
      incidentNumber,
      serviceName,
      environment,
      incidentStartTime,
      timeWindowMinutesBefore = 15,
      timeWindowMinutesAfter = 30,
    } = params;

    const startMs = new Date(incidentStartTime).getTime() - timeWindowMinutesBefore * 60 * 1000;
    const endMs = new Date(incidentStartTime).getTime() + timeWindowMinutesAfter * 60 * 1000;

    const windowStart = new Date(startMs).toISOString();
    const windowEnd = new Date(endMs).toISOString();

    // 1. Fetch Metrics
    const metricQuery: BoundedMetricQuery = {
      service: serviceName,
      environment,
      metricType: 'error_rate',
      window: '5m',
      startTime: windowStart,
      endTime: windowEnd,
      stepSeconds: 60,
    };
    const metricResult = await this.evidenceSource.getMetrics(metricQuery);

    // 2. Fetch Logs
    const logQuery: BoundedLogQuery = {
      service: serviceName,
      environment,
      level: 'error',
      startTime: windowStart,
      endTime: windowEnd,
      limit: 100,
    };
    const logResult = await this.evidenceSource.getLogs(logQuery);

    // 3. Fetch Deployments
    const deploymentQuery: BoundedDeploymentQuery = {
      service: serviceName,
      environment,
      startTime: new Date(startMs - 30 * 60 * 1000).toISOString(), // look back additional 30m for deployments
      endTime: windowEnd,
    };
    const deploymentResult = await this.evidenceSource.getDeployments(deploymentQuery);

    const items: EvidenceItem[] = [];

    // Process Deployments into Evidence Items
    const deployments: DeploymentEvidence[] = Array.isArray(deploymentResult) ? deploymentResult : [];
    for (const dep of deployments) {
      const scoreComponents = calculateCorrelationScore({
        eventTimestamp: dep.deployedAt,
        incidentStartTimestamp: incidentStartTime,
        eventService: dep.serviceName,
        incidentService: serviceName,
        severity: 'high',
        isSignatureNovel: true,
      });

      items.push({
        id: `evi-dep-${dep.id}`,
        incidentId,
        source: 'deployments',
        title: `Deployment ${dep.version} (${dep.commitSha.slice(0, 7)})`,
        summary: `Deployment to ${dep.environment} occurred at ${dep.deployedAt} by ${dep.deployedBy}.`,
        timestamp: dep.deployedAt,
        score: scoreComponents.finalScore,
        scoreComponents,
        confidence: 'high',
        correlationVsCausation: 'correlated', // Spec requirement: proximity is correlation, never causation
        payload: { ...dep },
      });
    }

    // Process Logs & Group Signatures into Evidence Items
    const logs: LogEntry[] = Array.isArray(logResult) ? logResult : [];
    const grouped = groupErrorsBySignature(logs);

    for (const group of grouped) {
      const scoreComponents = calculateCorrelationScore({
        eventTimestamp: group.firstSeen,
        incidentStartTimestamp: incidentStartTime,
        eventService: group.service,
        incidentService: serviceName,
        severity: 'error',
        isSignatureNovel: true,
      });

      items.push({
        id: `evi-sig-${group.signature}`,
        incidentId,
        source: 'logs',
        title: `Error Signature [${group.signature}]: ${group.errorType}`,
        summary: `${group.count} repeated occurrences of "${group.normalizedMessage}". First seen: ${group.firstSeen}, last seen: ${group.lastSeen}.`,
        timestamp: group.firstSeen,
        signature: group.signature,
        score: scoreComponents.finalScore,
        scoreComponents,
        confidence: group.count > 3 ? 'high' : 'medium',
        correlationVsCausation: 'suspected_trigger',
        payload: { ...group },
      });
    }

    // Process Metrics into Evidence Items
    let metricPoints: { timestamp: string; value: number }[] = [];
    if ('points' in metricResult && Array.isArray((metricResult as MetricSeries).points)) {
      metricPoints = (metricResult as MetricSeries).points;
      const peakPoint = metricPoints.reduce(
        (max, p) => (p.value > max.value ? p : max),
        { timestamp: windowStart, value: 0 }
      );

      if (peakPoint.value > 1.0) {
        const scoreComponents = calculateCorrelationScore({
          eventTimestamp: peakPoint.timestamp,
          incidentStartTimestamp: incidentStartTime,
          eventService: serviceName,
          incidentService: serviceName,
          severity: peakPoint.value > 5.0 ? 'fatal' : 'error',
          isSignatureNovel: true,
        });

        items.push({
          id: `evi-met-${crypto.createHash('sha1').update(peakPoint.timestamp + serviceName).digest('hex').slice(0, 8)}`,
          incidentId,
          source: 'metrics',
          title: `Peak Error Rate ${peakPoint.value}%`,
          summary: `Service ${serviceName} metric error_rate crossed critical threshold peaking at ${peakPoint.value}% at ${peakPoint.timestamp}.`,
          timestamp: peakPoint.timestamp,
          score: scoreComponents.finalScore,
          scoreComponents,
          confidence: 'high',
          correlationVsCausation: 'correlated',
          payload: { peakPoint, seriesSummary: (metricResult as MetricSeries).unit },
        });
      }
    }

    // Sort evidence items by score descending
    items.sort((a, b) => b.score - a.score);

    // 4. Deterministic Rule-Based Diagnostics (Appendix F.2, Task 7)
    const diagnosticFinding = evaluateDeterministicDiagnostics({
      serviceName,
      errorRatePoints: metricPoints,
      groupedErrors: grouped,
      deployments,
      evidenceItems: items,
      incidentStartTime,
    });

    return {
      incidentId,
      incidentNumber,
      serviceName,
      environment,
      timeWindow: {
        start: windowStart,
        end: windowEnd,
      },
      items,
      sourceBreakdown: {
        metricsCount: items.filter((i) => i.source === 'metrics').length,
        logsCount: items.filter((i) => i.source === 'logs').length,
        deploymentsCount: items.filter((i) => i.source === 'deployments').length,
        sourceSnippetsCount: items.filter((i) => i.source === 'github_source').length,
      },
      diagnosticFinding,
      generatedAt: new Date().toISOString(),
    };
  }
}
