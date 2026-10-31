/**
 * SentinelOps Incident Reports & Evidence Download Controller
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9, §8, §9
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import { ReportsService } from './reports.service.ts';
import type {
  UpdateReportNarrativeDto,
  ReportStatus,
  ReportExportFormat,
} from '../../../packages/contracts/src/reports.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export class ReportsController {
  private reportsService: ReportsService;

  constructor(reportsService?: ReportsService) {
    this.reportsService = reportsService || new ReportsService();
  }

  /**
   * GET /api/v1/incidents/:id/report?format=json|md
   * Exports or previews the incident report in JSON or Markdown.
   */
  public getIncidentReport(
    incidentId: string,
    format: ReportExportFormat = 'json'
  ) {
    return this.reportsService.exportReport(incidentId, format);
  }

  /**
   * POST /api/v1/incidents/:id/reports/generate
   * Generates or refreshes a post-incident report.
   * RBAC: Responder or Admin required.
   */
  public generateIncidentReport(
    incidentId: string,
    body: Record<string, unknown> = {},
    actorRole: string = 'viewer',
    actorId: string = 'system'
  ) {
    if (actorRole !== 'responder' && actorRole !== 'admin') {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden',
        detail: 'Role "viewer" is not permitted to generate post-incident reports.',
      });
    }

    return this.reportsService.generateReport(incidentId, body as any, actorId);
  }

  /**
   * GET /api/v1/incidents/:id/reports
   * Lists historical reports for a specific incident with pagination.
   */
  public listIncidentReports(
    incidentId: string,
    page: number = 1,
    limit: number = 20
  ) {
    return this.reportsService.listReports({
      incidentId,
      page,
      limit,
    });
  }

  /**
   * GET /api/v1/reports
   * Lists all reports across incidents with optional status filter and pagination.
   */
  public listReports(
    status?: ReportStatus,
    incidentId?: string,
    page: number = 1,
    limit: number = 20
  ) {
    return this.reportsService.listReports({
      status,
      incidentId,
      page,
      limit,
    });
  }

  /**
   * GET /api/v1/reports/:id
   * Retrieves a single report record by ID.
   */
  public getReportById(reportId: string) {
    return this.reportsService.getReportById(reportId);
  }

  /**
   * PUT /api/v1/reports/:id
   * Updates the report narrative, executive summary, or action items.
   * Preserves authoritative facts (evidence, timeline, verification).
   * Enforces optimistic locking version check (HTTP 409 Conflict).
   * RBAC: Responder or Admin required.
   */
  public updateReport(
    reportId: string,
    dto: UpdateReportNarrativeDto,
    actorRole: string = 'viewer',
    actorId: string = 'operator'
  ) {
    if (actorRole !== 'responder' && actorRole !== 'admin') {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden',
        detail: 'Role "viewer" is not permitted to update report narratives.',
      });
    }

    if (typeof dto.version !== 'number') {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Bad Request',
        detail: 'Property "version" is required for optimistic locking.',
      });
    }

    return this.reportsService.updateReportNarrative(reportId, dto, actorId);
  }

  /**
   * GET /api/v1/evidence/:id/download?format=json|raw
   * Secure evidence download with role-gating and path-traversal prevention.
   * RBAC: Responder or Admin required.
   */
  public downloadEvidence(
    evidenceId: string,
    format: 'json' | 'raw' = 'json',
    actorRole: string = 'viewer',
    actorId: string = 'anonymous'
  ) {
    return this.reportsService.downloadEvidence(evidenceId, format, actorRole, actorId);
  }
}

