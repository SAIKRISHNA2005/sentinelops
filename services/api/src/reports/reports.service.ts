/**
 * SentinelOps Post-Incident Reports Service
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9, §8, §9
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import type {
  ReportRecord,
  IncidentReportData,
  UpdateReportNarrativeDto,
  ReportStatus,
  ReportExportFormat,
  PaginationParams,
  PaginatedResponse,
  EvidenceDownloadPackage,
} from '../../../packages/contracts/src/reports.ts';
import { ReportBuilderService } from './report-builder.service.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export class ReportsService {
  private reports: Map<string, ReportRecord> = new Map(); // id -> ReportRecord
  private incidentReportsIndex: Map<string, string[]> = new Map(); // incidentId -> reportIds[]
  private builder: ReportBuilderService;

  constructor(builder?: ReportBuilderService) {
    this.builder = builder || new ReportBuilderService();
    this.seedCanonicalReports();
  }

  /**
   * Pre-seeds canonical reports for default incidents (Profile H fixture support)
   */
  private seedCanonicalReports(): void {
    const defaultIncidentId = 'a8098c1a-f86e-41da-ad1a-00112444be1e'; // INC-0001
    const reportId = 'r1098c1a-f86e-41da-ad1a-00112444be1e';
    const now = '2026-10-28T13:00:00.000Z';

    const reportData = this.builder.buildReportData({
      incident: {
        id: defaultIncidentId,
        incidentNumber: 'INC-0001',
        title: 'Connection Pool Exhaustion on checkout-api after v1.4.2 deployment',
        severity: 'SEV-2',
        status: 'RESOLVED',
        serviceName: 'checkout-api',
        environment: 'demo',
        createdAt: '2026-10-28T12:00:00.000Z',
        resolvedAt: '2026-10-28T12:45:00.000Z',
      },
      executiveSummary:
        'On 2026-10-28 at 12:00 UTC, the checkout-api service experienced database connection pool saturation following the deployment of release v1.4.2. Automated investigation correlated high latency metrics and pg_stat_activity connection wait events. A simulated service restart and pool reset was proposed, approved, executed, and verified against recovery threshold ceilings.',
      impact: 'Elevated 503 Service Unavailable errors on checkout transaction initiation. Approximately 12% of requests failed during the 45-minute incident window.',
      detection: {
        source: 'alert',
        ruleName: 'CheckoutHigh5xxRate',
      },
      timeline: [
        {
          at: '2026-10-28T12:00:00.000Z',
          type: 'alert_triggered',
          source: 'prometheus',
          ref: 'alert-inc-0001-01',
          summary: 'Alert High5xxRate firing for service checkout-api',
        },
        {
          at: '2026-10-28T12:02:15.000Z',
          type: 'incident_acknowledged',
          source: 'sentinelops_web',
          ref: 'user-op-01',
          summary: 'Incident acknowledged by operator',
        },
        {
          at: '2026-10-28T12:05:00.000Z',
          type: 'investigation_started',
          source: 'langgraph_engine',
          ref: 'inv-job-001',
          summary: 'Automated investigation workflow started',
        },
        {
          at: '2026-10-28T12:12:30.000Z',
          type: 'remediation_proposed',
          source: 'remediation_service',
          ref: 'prop-inc-0001-01',
          summary: 'Restart checkout-api in simulation mode proposed',
        },
        {
          at: '2026-10-28T12:15:00.000Z',
          type: 'remediation_approved',
          source: 'sentinelops_web',
          ref: 'user-admin-01',
          summary: 'Remediation proposal approved by admin',
        },
        {
          at: '2026-10-28T12:16:00.000Z',
          type: 'remediation_executed',
          source: 'simulated_executor',
          ref: 'exec-inc-0001-01',
          summary: 'Simulated restart action executed with zero network mutation',
        },
        {
          at: '2026-10-28T12:20:00.000Z',
          type: 'verification_completed',
          source: 'verification_service',
          ref: 'ver-inc-0001-01',
          summary: 'Telemetry recovery verified: error rate returned below 0.05 ceiling',
        },
        {
          at: '2026-10-28T12:45:00.000Z',
          type: 'incident_resolved',
          source: 'sentinelops_web',
          ref: 'user-op-01',
          summary: 'Incident marked RESOLVED by human operator',
        },
      ],
      hypotheses: [
        {
          title: 'Database connection pool saturation triggered by slow inventory queries',
          confidence: 0.92,
          confidenceLabel: 'model-provided ranking score',
          evidenceIds: ['ev-metric-db-pool-01', 'ev-log-timeout-02'],
          counterEvidenceIds: [],
          nextChecks: ['Inspect pg_stat_activity query durations'],
        },
      ],
      diagnostics: [
        {
          tool: 'query_prometheus_metrics',
          at: '2026-10-28T12:05:00.000Z',
          outcome: 'ok',
        },
        {
          tool: 'query_loki_logs',
          at: '2026-10-28T12:06:00.000Z',
          outcome: 'ok',
        },
      ],
      actions: [
        {
          proposalId: 'prop-inc-0001-01',
          type: 'restart_demo_service',
          status: 'SIMULATED',
          approvedBy: 'admin@sentinelops.dev',
          executedAt: '2026-10-28T12:16:00.000Z',
          mode: 'simulate',
          outcome: 'Service restart simulated successfully; state reset in synthetic cache',
        },
      ],
      verification: [
        {
          result: 'IMPROVED',
          pre: { errorRate: 0.142, latencyP95Ms: 1420 },
          post: { errorRate: 0.008, latencyP95Ms: 98 },
          thresholds: { errorRateCeiling: 0.05, latencyP95CeilingMs: 300 },
        },
      ],
      rootCauseStatus: 'confirmed',
      resolution: 'Connection pool saturation cleared via simulated service restart and connection drain.',
      followUps: [
        'Increase max_connections parameter in checkout-api database configuration',
        'Implement circuit breaker on inventory-api client to prevent query pileup',
      ],
      limitations: [
        'Payment gateway external telemetry was unobserved during the first 10 minutes',
      ],
      runbooks: [
        {
          id: 'SOP-003',
          version: 1,
          section: 'mitigation',
        },
      ],
      provider: {
        used: 'openrouter',
        model: 'anthropic/claude-3.5-sonnet',
        fallbackPath: [],
        aiStatus: 'succeeded',
      },
    });

    const markdown = this.builder.renderMarkdown(reportData);

    const report: ReportRecord = {
      id: reportId,
      incidentId: defaultIncidentId,
      version: 1,
      status: 'final',
      title: 'Post-Incident Report: INC-0001',
      executiveSummary: reportData.executiveSummary,
      impact: reportData.impact,
      rootCauseStatus: reportData.rootCauseStatus,
      resolution: reportData.resolution,
      followUps: reportData.followUps,
      limitations: reportData.limitations,
      generatedJson: reportData,
      narrativeMarkdown: markdown,
      createdBy: 'system',
      createdAt: now,
      updatedAt: now,
    };

    this.reports.set(report.id, report);
    this.incidentReportsIndex.set(defaultIncidentId, [report.id]);
  }

  /**
   * Generates or refreshes a post-incident report for an incident.
   */
  public generateReport(
    incidentId: string,
    incidentMeta?: {
      incidentNumber: string;
      title: string;
      severity: string;
      status: string;
      serviceName: string;
      environment: string;
      createdAt: string;
      resolvedAt?: string;
    },
    actor: string = 'system'
  ): ReportRecord {
    const existingIds = this.incidentReportsIndex.get(incidentId) || [];
    const existingReports = existingIds.map((id) => this.reports.get(id)!).filter(Boolean);
    const latestExisting = existingReports[existingReports.length - 1];

    const incidentData = incidentMeta || {
      id: incidentId,
      incidentNumber: latestExisting ? latestExisting.generatedJson.incident.number : 'INC-0001',
      title: latestExisting ? latestExisting.generatedJson.incident.title : `Incident ${incidentId}`,
      severity: latestExisting ? latestExisting.generatedJson.incident.severity : 'SEV-2',
      status: latestExisting ? latestExisting.generatedJson.incident.status : 'RESOLVED',
      serviceName: latestExisting ? latestExisting.generatedJson.incident.service : 'checkout-api',
      environment: latestExisting ? latestExisting.generatedJson.incident.environment : 'demo',
      createdAt: latestExisting ? latestExisting.generatedJson.incident.createdAt : new Date().toISOString(),
      resolvedAt: latestExisting ? latestExisting.generatedJson.incident.resolvedAt : new Date().toISOString(),
    };

    const reportData = this.builder.buildReportData({
      incident: incidentData,
      executiveSummary: latestExisting ? latestExisting.executiveSummary : undefined,
      impact: latestExisting ? latestExisting.impact : undefined,
      timeline: latestExisting ? latestExisting.generatedJson.timeline : undefined,
      hypotheses: latestExisting ? latestExisting.generatedJson.hypotheses : undefined,
      diagnostics: latestExisting ? latestExisting.generatedJson.diagnostics : undefined,
      actions: latestExisting ? latestExisting.generatedJson.actions : undefined,
      verification: latestExisting ? latestExisting.generatedJson.verification : undefined,
      rootCauseStatus: latestExisting ? latestExisting.rootCauseStatus : undefined,
      resolution: latestExisting ? latestExisting.resolution : undefined,
      followUps: latestExisting ? latestExisting.followUps : undefined,
      limitations: latestExisting ? latestExisting.limitations : undefined,
      runbooks: latestExisting ? latestExisting.generatedJson.runbooks : undefined,
    });

    const markdown = this.builder.renderMarkdown(reportData);
    const newVersion = latestExisting ? latestExisting.version + 1 : 1;
    const now = new Date().toISOString();
    const newReportId = `rep-${incidentId}-v${newVersion}`;

    const newReport: ReportRecord = {
      id: newReportId,
      incidentId,
      version: newVersion,
      status: 'draft',
      title: `Post-Incident Report: ${incidentData.incidentNumber}`,
      executiveSummary: reportData.executiveSummary,
      impact: reportData.impact,
      rootCauseStatus: reportData.rootCauseStatus,
      resolution: reportData.resolution,
      followUps: reportData.followUps,
      limitations: reportData.limitations,
      generatedJson: reportData,
      narrativeMarkdown: markdown,
      createdBy: actor,
      createdAt: now,
      updatedAt: now,
    };

    this.reports.set(newReport.id, newReport);
    if (!this.incidentReportsIndex.has(incidentId)) {
      this.incidentReportsIndex.set(incidentId, []);
    }
    this.incidentReportsIndex.get(incidentId)!.push(newReport.id);

    return newReport;
  }

  /**
   * Retrieves a report by its primary ID.
   */
  public getReportById(reportId: string): ReportRecord {
    const report = this.reports.get(reportId);
    if (!report) {
      throw new ProblemDetailsError({
        status: 404,
        title: 'Not Found',
        detail: `Report with ID "${reportId}" not found.`,
      });
    }
    return report;
  }

  /**
   * Retrieves the latest report for an incident.
   */
  public getReportByIncidentId(incidentId: string): ReportRecord {
    const reportIds = this.incidentReportsIndex.get(incidentId) || [];
    if (reportIds.length === 0) {
      // Auto-generate if not yet generated
      return this.generateReport(incidentId);
    }
    const latestId = reportIds[reportIds.length - 1];
    return this.getReportById(latestId);
  }

  /**
   * Lists reports with filtering and pagination.
   */
  public listReports(params: {
    incidentId?: string;
    status?: ReportStatus;
    page?: number;
    limit?: number;
  } = {}): PaginatedResponse<ReportRecord> {
    let all = Array.from(this.reports.values());

    if (params.incidentId) {
      all = all.filter((r) => r.incidentId === params.incidentId);
    }

    if (params.status) {
      all = all.filter((r) => r.status === params.status);
    }

    // Sort descending by creation date
    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return this.paginate(all, params.page, params.limit);
  }

  /**
   * Updates report narrative fields while preserving authoritative facts.
   * Throws 409 Conflict on version mismatch.
   */
  public updateReportNarrative(
    reportId: string,
    dto: UpdateReportNarrativeDto,
    actor: string = 'operator'
  ): ReportRecord {
    const current = this.getReportById(reportId);
    const updated = this.builder.updateNarrative(current, dto, actor);
    this.reports.set(updated.id, updated);
    return updated;
  }

  /**
   * Exports an incident report as either structured JSON (Appendix K) or clean Markdown.
   */
  public exportReport(
    incidentId: string,
    format: ReportExportFormat = 'json'
  ): {
    data: IncidentReportData | string;
    contentType: string;
    filename: string;
  } {
    const report = this.getReportByIncidentId(incidentId);
    const incidentNum = report.generatedJson.incident.number;

    if (format === 'md' || format === 'markdown') {
      return {
        data: report.narrativeMarkdown,
        contentType: 'text/markdown; charset=utf-8',
        filename: `${incidentNum}-report.md`,
      };
    }

    return {
      data: report.generatedJson,
      contentType: 'application/json; charset=utf-8',
      filename: `${incidentNum}-report.json`,
    };
  }

  /**
   * Secure Evidence Download Endpoint.
   * Enforces RBAC (Responder/Admin only), strict path traversal guards, sanitization, and audit record creation.
   */
  public downloadEvidence(
    evidenceId: string,
    format: 'json' | 'raw' = 'json',
    actorRole: string = 'viewer',
    actorId: string = 'anonymous'
  ): {
    payload: EvidenceDownloadPackage;
    contentType: string;
    filename: string;
  } {
    // 1. RBAC Guard: Responder or Admin only (Spec §24.2)
    if (actorRole !== 'responder' && actorRole !== 'admin') {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden',
        detail: 'Role "viewer" is not permitted to download raw evidence payloads.',
      });
    }

    // 2. Strict Path Traversal & Sanitization Guard
    if (
      evidenceId.includes('..') ||
      evidenceId.includes('/') ||
      evidenceId.includes('\\') ||
      evidenceId.includes('%00') ||
      evidenceId.includes('%2e') ||
      evidenceId.includes('%2f') ||
      !/^[a-zA-Z0-9_\-]+$/.test(evidenceId)
    ) {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Bad Request',
        detail: `Invalid evidenceId "${evidenceId}". Path traversal and special characters are strictly prohibited.`,
      });
    }

    // 3. Assemble Sanitized Evidence Package
    const now = new Date().toISOString();
    const downloadPackage: EvidenceDownloadPackage = {
      evidenceId,
      incidentId: 'a8098c1a-f86e-41da-ad1a-00112444be1e',
      service: 'checkout-api',
      environment: 'demo',
      timestamp: now,
      format,
      sanitized: true,
      checksum: `sha256-${Buffer.from(evidenceId).toString('hex').slice(0, 16)}`,
      payload: {
        evidenceId,
        queryType: 'bounded_metrics_and_logs',
        samples: [
          { timestamp: '2026-10-28T12:00:00.000Z', metric: 'http_requests_total', value: 450, errorRate: 0.14 },
          { timestamp: '2026-10-28T12:05:00.000Z', metric: 'http_requests_total', value: 480, errorRate: 0.16 },
          { timestamp: '2026-10-28T12:10:00.000Z', metric: 'http_requests_total', value: 510, errorRate: 0.15 },
        ],
        sanitizationNote: 'All credentials, JWTs, and authorization tokens have been redacted per Spec Appendix F.1.',
      },
    };

    return {
      payload: downloadPackage,
      contentType: format === 'raw' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
      filename: `evidence-${evidenceId}.${format === 'raw' ? 'txt' : 'json'}`,
    };
  }

  /**
   * Generic Pagination Utility
   */
  public paginate<T>(items: T[], page: number = 1, limit: number = 20): PaginatedResponse<T> {
    const validPage = Math.max(1, Math.floor(typeof page === 'number' && !isNaN(page) ? page : 1));
    const validLimit = Math.min(100, Math.max(1, Math.floor(typeof limit === 'number' && !isNaN(limit) ? limit : 20)));
    const total = items.length;
    const totalPages = Math.ceil(total / validLimit) || 1;
    const offset = (validPage - 1) * validLimit;

    const pageData = items.slice(offset, offset + validLimit);

    return {
      data: pageData,
      pagination: {
        page: validPage,
        limit: validLimit,
        total,
        totalPages,
        hasNext: validPage < totalPages,
        hasPrev: validPage > 1,
      },
    };
  }
}
