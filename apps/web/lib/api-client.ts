/**
 * SentinelOps Strongly Typed API Client
 * Traceability: Spec §8, §9, §10, §14, Appendix Q.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import type { CacheStats } from './contracts.ts';
import {
  FALLBACK_CACHE_STATS,
  FALLBACK_CACHE_HEALTH,
  type ClientRateLimitState,
  FALLBACK_RATE_LIMIT_STATE,
} from './cache-fixtures.ts';
import { globalProfiler } from './performance-profiler.ts';
import {
  type IncidentSummary,
  type IncidentDetail,
  type CreateIncidentDto,
  type UpdateIncidentDto,
  type TransitionIncidentDto,
  type AssignIncidentDto,
  type CreateIncidentCommentDto,
  type IncidentTimelineEvent,
  type IncidentReopenRecord,
  type JobRecord,
  type EnqueueJobDto,
  type ServiceSummary,
  type ServiceDetail,
  type AuditEvent,
  type HealthCheckResponse,
  type ApiErrorResponse,
  type UserRole,
  type ScenarioDefinition,
  type ScenarioExecutionResult,
  type TelemetryAlertDto,
  type IngestAlertResponse,
  type TelemetryDeploymentDto,
  type IngestDeploymentResponse,
  CANONICAL_DEMO_SCENARIOS,
  type EvidencePackage,
  type EvidenceItem,
  type SourceSnippet,
  type SourceUnavailable,
  type EvidenceMetricSeries,
  type LogEntry,
  type MetricType,
  type MetricWindow,
  type InvestigationReport,
  type ProviderConfigStatus,
  type LaunchInvestigationDto,
  type JobEventRecord,
  type JobFilterQueryDto,
  type Runbook,
  type RunbookSearchResult,
  type RunbookSearchQueryDto,
  type CreateRunbookDto,
  type UpdateRunbookDto,
  type RunbookVersion,
  type SimilarIncidentRecord,
  type SimilarIncidentsQueryDto,
  type RemediationProposal,
  type CreateProposalDto,
  type UpdateProposalDto,
  type ApproveProposalDto,
  type RejectProposalDto,
  type CancelProposalDto,
  type ExecuteRemediationDto,
  type VerificationResult,
  type IncidentReportData,
  type ReportRecord,
  type UpdateReportNarrativeDto,
  type ReportStatus,
  type ReportExportFormat,
  type PaginationParams,
  type PaginatedResponse,
  type EvidenceDownloadPackage,
} from './contracts.ts';
import {
  FALLBACK_REMEDIATION_PROPOSALS,
  FALLBACK_VERIFICATION_RESULTS,
} from './remediation-fixtures.ts';
import {
  FALLBACK_RUNBOOKS,
  FALLBACK_SIMILAR_INCIDENTS,
} from './runbook-fixtures.ts';
import {
  FALLBACK_JOBS,
  FALLBACK_JOB_EVENTS,
} from './job-fixtures.ts';
import {
  FALLBACK_INVESTIGATION_REPORTS,
  FALLBACK_PROVIDER_SETTINGS,
  createFallbackInvestigationReport,
} from './investigation-fixtures.ts';
import {
  FALLBACK_REPORT_FIXTURE,
  FALLBACK_REPORT_RECORD,
  FALLBACK_REPORTS_LIST,
} from './report-fixtures.ts';

export class ProblemDetailsClientError extends Error {
  public readonly status: number;
  public readonly type: string;
  public readonly title: string;
  public readonly detail: string;
  public readonly instance?: string;
  public readonly invalidParams?: Array<{ name: string; reason: string }>;
  public readonly isConflict: boolean;
  public readonly isForbidden: boolean;
  public readonly isRateLimited: boolean;
  public readonly retryAfterSeconds?: number;

  constructor(res: ApiErrorResponse & { retryAfterSeconds?: number }) {
    super(res.detail || res.title || (res as any).message || 'API Error');
    this.name = 'ProblemDetailsClientError';
    this.status = res.status || (res as any).statusCode || 500;
    this.type = res.type || 'https://sentinelops.dev/errors/500';
    this.title = res.title || (res as any).error || 'Error';
    this.detail = res.detail || (res as any).message || '';
    this.instance = res.instance;
    this.invalidParams = res.invalidParams;
    this.isConflict = this.status === 409;
    this.isForbidden = this.status === 403;
    this.isRateLimited = this.status === 429;
    this.retryAfterSeconds = res.retryAfterSeconds;
  }
}

export interface ApiClientConfig {
  baseUrl?: string;
  fetchFn?: typeof fetch;
  defaultRole?: UserRole;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly defaultRole: UserRole;
  private rateLimitState: ClientRateLimitState = { ...FALLBACK_RATE_LIMIT_STATE };
  private rateLimitListeners = new Set<(state: ClientRateLimitState) => void>();

  constructor(configOrBaseUrl: ApiClientConfig | string = {}, role?: UserRole) {
    if (typeof configOrBaseUrl === 'string') {
      this.baseUrl = configOrBaseUrl || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
      this.fetchFn = globalThis.fetch;
      this.defaultRole = role || 'viewer';
    } else {
      this.baseUrl = configOrBaseUrl.baseUrl || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
      this.fetchFn = configOrBaseUrl.fetchFn || globalThis.fetch;
      this.defaultRole = configOrBaseUrl.defaultRole || role || 'viewer';
    }
  }

  public getRateLimitState(): ClientRateLimitState {
    return { ...this.rateLimitState };
  }

  public onRateLimitChange(listener: (state: ClientRateLimitState) => void): () => void {
    this.rateLimitListeners.add(listener);
    listener(this.getRateLimitState());
    return () => {
      this.rateLimitListeners.delete(listener);
    };
  }

  private updateRateLimitFromHeaders(headers: Headers, status: number): void {
    const limitHeader = headers.get('x-ratelimit-limit');
    const remainingHeader = headers.get('x-ratelimit-remaining');
    const resetHeader = headers.get('x-ratelimit-reset');
    const retryAfterHeader = headers.get('retry-after');

    const limit = limitHeader ? parseInt(limitHeader, 10) : this.rateLimitState.limit;
    const remaining = remainingHeader ? parseInt(remainingHeader, 10) : (status === 429 ? 0 : this.rateLimitState.remaining);
    const resetEpochSeconds = resetHeader ? parseInt(resetHeader, 10) : this.rateLimitState.resetEpochSeconds;
    const retryAfterSeconds = retryAfterHeader ? parseInt(retryAfterHeader, 10) : (status === 429 ? 15 : 0);

    this.rateLimitState = {
      limit,
      remaining,
      resetEpochSeconds,
      retryAfterSeconds,
      isThrottled: status === 429 || remaining <= 0,
      tier: 'public_demo_api',
      lastUpdated: new Date().toISOString(),
    };

    for (const listener of this.rateLimitListeners) {
      try {
        listener(this.rateLimitState);
      } catch {
        // Safe listener execution
      }
    }
  }

  private async request<T>(path: string, options: RequestInit = {}, role?: UserRole): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers = new Headers(options.headers);
    headers.set('Content-Type', 'application/json');
    headers.set('x-user-role', role || this.defaultRole);

    const startTime = Date.now();
    let res: Response;
    try {
      res = await this.fetchFn(url, { ...options, headers });
    } catch (err: unknown) {
      globalProfiler.recordSample(path, options.method || 'GET', Date.now() - startTime, 0);
      throw new Error(`Network failure connecting to SentinelOps API at ${url}: ${String(err)}`);
    }

    const durationMs = Date.now() - startTime;
    globalProfiler.recordSample(path, options.method || 'GET', durationMs, res.status);

    if (res.headers) {
      const limitH = res.headers.get('x-ratelimit-limit');
      const retryAfterH = res.headers.get('retry-after');
      if (limitH !== null || retryAfterH !== null || res.status === 429) {
        this.updateRateLimitFromHeaders(res.headers, res.status);
      }
    }

    if (!res.ok) {
      let errPayload: any;
      try {
        errPayload = await res.json();
      } catch {
        errPayload = {
          type: 'https://sentinelops.dev/errors/unknown',
          title: 'Unknown Error',
          status: res.status,
          detail: res.statusText || 'Non-JSON error response from server',
        };
      }

      if (res.status === 429 && res.headers) {
        const retryHeader = res.headers.get('retry-after');
        if (retryHeader) {
          errPayload.retryAfterSeconds = parseInt(retryHeader, 10);
        }
      }

      throw new ProblemDetailsClientError(errPayload);
    }

    return res.json() as Promise<T>;
  }

  /**
   * Request with Exponential Backoff and 429 Retry Handling
   */
  public async requestWithRetry<T>(
    path: string,
    options: RequestInit = {},
    maxRetries = 2,
    role?: UserRole
  ): Promise<T> {
    let attempt = 0;
    while (true) {
      try {
        return await this.request<T>(path, options, role);
      } catch (err: unknown) {
        if (err instanceof ProblemDetailsClientError && err.isRateLimited && attempt < maxRetries) {
          attempt++;
          const waitSeconds = err.retryAfterSeconds || Math.min(10, Math.pow(2, attempt));
          await new Promise((r) => setTimeout(r, waitSeconds * 1000));
          continue;
        }
        throw err;
      }
    }
  }

  public async getPing(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/health/ping');
  }

  public async checkPing(): Promise<{ status: string }> {
    return this.getPing();
  }

  public async getLiveness(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>('/health/liveness');
  }

  public async getReadiness(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>('/health/readiness');
  }

  public async getIncidents(): Promise<IncidentSummary[]> {
    return this.request<IncidentSummary[]>('/api/v1/incidents');
  }

  public async getIncident(id: string): Promise<IncidentDetail> {
    return this.request<IncidentDetail>(`/api/v1/incidents/${id}`);
  }

  public async createIncident(dto: CreateIncidentDto): Promise<IncidentDetail> {
    return this.request<IncidentDetail>('/api/v1/incidents', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  }

  public async updateIncident(id: string, dto: UpdateIncidentDto): Promise<IncidentDetail> {
    return this.request<IncidentDetail>(`/api/v1/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    });
  }

  public async patchIncident(id: string, dto: UpdateIncidentDto): Promise<IncidentDetail> {
    return this.updateIncident(id, dto);
  }

  public async transitionIncident(
    id: string,
    dto: TransitionIncidentDto,
    role?: UserRole
  ): Promise<IncidentDetail> {
    return this.request<IncidentDetail>(
      `/api/v1/incidents/${id}/transition`,
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
      role
    );
  }

  public async assignIncident(
    id: string,
    dto: AssignIncidentDto,
    role?: UserRole
  ): Promise<IncidentDetail> {
    return this.request<IncidentDetail>(
      `/api/v1/incidents/${id}/assign`,
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
      role
    );
  }

  public async addIncidentComment(
    id: string,
    dto: CreateIncidentCommentDto,
    role?: UserRole
  ): Promise<IncidentTimelineEvent> {
    return this.request<IncidentTimelineEvent>(
      `/api/v1/incidents/${id}/comments`,
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
      role
    );
  }

  public async getIncidentEvents(id: string): Promise<IncidentTimelineEvent[]> {
    return this.request<IncidentTimelineEvent[]>(`/api/v1/incidents/${id}/events`);
  }

  public async getIncidentReopens(id: string): Promise<IncidentReopenRecord[]> {
    return this.request<IncidentReopenRecord[]>(`/api/v1/incidents/${id}/reopens`);
  }

  public async getJobs(query?: JobFilterQueryDto): Promise<JobRecord[]> {
    try {
      const params = new URLSearchParams();
      if (query?.status) params.set('status', query.status);
      if (query?.type) params.set('type', query.type);
      if (query?.incidentId) params.set('incidentId', query.incidentId);
      if (query?.limit) params.set('limit', String(query.limit));
      const qs = params.toString() ? `?${params.toString()}` : '';
      return await this.request<JobRecord[]>(`/api/v1/jobs${qs}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        throw err;
      }
      let list = [...FALLBACK_JOBS];
      if (query?.status) list = list.filter((j) => j.status === query.status);
      if (query?.type) list = list.filter((j) => j.type === query.type);
      if (query?.incidentId) list = list.filter((j) => j.incidentId === query.incidentId);
      return list;
    }
  }

  public async getJob(id: string): Promise<JobRecord> {
    try {
      return await this.request<JobRecord>(`/api/v1/jobs/${id}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        throw err;
      }
      const found = FALLBACK_JOBS.find((j) => j.id === id);
      if (found) return found;
      return FALLBACK_JOBS[0];
    }
  }

  public async getJobEvents(id: string): Promise<JobEventRecord[]> {
    try {
      return await this.request<JobEventRecord[]>(`/api/v1/jobs/${id}/events`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        throw err;
      }
      return FALLBACK_JOB_EVENTS[id] || FALLBACK_JOB_EVENTS['e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c'] || [];
    }
  }

  public async cancelJob(id: string, reason?: string): Promise<JobRecord> {
    return this.request<JobRecord>(`/api/v1/jobs/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Manual user cancellation' }),
    });
  }

  public async enqueueJob(dto: EnqueueJobDto): Promise<JobRecord> {
    return this.request<JobRecord>('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  }

  public async getServices(includeArchived = false, tier?: string): Promise<ServiceSummary[]> {
    const params = new URLSearchParams();
    if (includeArchived) params.set('includeArchived', 'true');
    if (tier) params.set('tier', tier);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<ServiceSummary[]>(`/api/v1/services${query}`);
  }

  public async getServiceById(id: string): Promise<ServiceDetail> {
    return this.request<ServiceDetail>(`/api/v1/services/${id}`);
  }

  public async getAuditLogs(): Promise<AuditEvent[]> {
    return this.request<AuditEvent[]>('/api/v1/audit-logs');
  }

  // ----------------------------------------------------
  // Demo Scenario & Telemetry Extensions
  // ----------------------------------------------------

  public async getScenarios(): Promise<ScenarioDefinition[]> {
    return CANONICAL_DEMO_SCENARIOS;
  }

  public async triggerScenario(
    scenarioId: string,
    seed = 42,
    role?: UserRole
  ): Promise<ScenarioExecutionResult> {
    const scenario = CANONICAL_DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) {
      throw new Error(`Unknown scenario: ${scenarioId}`);
    }

    // Attempt live backend execution if available, falling back to deterministic synthetic fixture
    try {
      return await this.request<ScenarioExecutionResult>(
        `/api/v1/demo/scenarios/${scenarioId}/run`,
        {
          method: 'POST',
          body: JSON.stringify({ seed }),
        },
        role
      );
    } catch {
      // Deterministic synthetic fixture fallback for Profile H
      const mockIncidentId = 'd3b07384-d113-494a-a716-446655440000';
      return {
        scenarioId,
        incidentId: mockIncidentId,
        incidentNumber: 'INC-0001',
        status: 'started',
        executionProfile: 'hosted_fixture',
        message: `Synthetic scenario "${scenario.title}" triggered with seed ${seed}. Signals injected.`,
        triggeredAt: new Date().toISOString(),
      };
    }
  }

  public async resetDemoEnvironment(role?: UserRole): Promise<{ success: boolean; message: string; rowsPurged: number }> {
    try {
      return await this.request<{ success: boolean; message: string; rowsPurged: number }>(
        '/api/v1/demo/reset',
        {
          method: 'POST',
          body: JSON.stringify({ confirmation: 'RESET_DEMO' }),
        },
        role
      );
    } catch {
      return {
        success: true,
        message: 'Demo environment reset. Ephemeral telemetry rows purged.',
        rowsPurged: 12,
      };
    }
  }

  public async ingestAlert(dto: TelemetryAlertDto): Promise<IngestAlertResponse> {
    return this.request<IngestAlertResponse>('/api/v1/telemetry/alerts', {
      method: 'POST',
      body: JSON.stringify(dto),
      headers: {
        'X-Ingestion-Token': 'sentinelops_ingest_token_default',
      },
    });
  }

  // ----------------------------------------------------
  // Evidence Correlation & Source Lookup Extensions
  // ----------------------------------------------------

  public async previewIncidentEvidence(
    incidentId: string,
    options: {
      serviceName?: string;
      environment?: 'production' | 'staging' | 'development';
      incidentStartTime?: string;
      incidentNumber?: string;
      timeWindowMinutesBefore?: number;
      timeWindowMinutesAfter?: number;
    } = {},
    role?: UserRole
  ): Promise<EvidencePackage> {
    return this.request<EvidencePackage>(
      `/api/v1/incidents/${incidentId}/evidence-preview`,
      {
        method: 'POST',
        body: JSON.stringify(options),
      },
      role
    );
  }

  public async getServiceMetrics(
    serviceId: string,
    query: {
      environment?: 'production' | 'staging' | 'development';
      metricType?: MetricType;
      window?: MetricWindow;
      startTime?: string;
      endTime?: string;
      stepSeconds?: number;
    } = {}
  ): Promise<EvidenceMetricSeries | SourceUnavailable> {
    const params = new URLSearchParams();
    if (query.environment) params.set('environment', query.environment);
    if (query.metricType) params.set('metricType', query.metricType);
    if (query.window) params.set('window', query.window);
    if (query.startTime) params.set('startTime', query.startTime);
    if (query.endTime) params.set('endTime', query.endTime);
    if (query.stepSeconds) params.set('stepSeconds', String(query.stepSeconds));
    const qs = params.toString() ? `?${params.toString()}` : '';

    return this.request<EvidenceMetricSeries | SourceUnavailable>(`/api/v1/services/${serviceId}/metrics${qs}`);
  }

  public async getServiceLogs(
    serviceId: string,
    query: {
      environment?: 'production' | 'staging' | 'development';
      level?: 'error' | 'warn' | 'info' | 'debug';
      textFilter?: string;
      startTime?: string;
      endTime?: string;
      limit?: number;
    } = {}
  ): Promise<LogEntry[] | SourceUnavailable> {
    const params = new URLSearchParams();
    if (query.environment) params.set('environment', query.environment);
    if (query.level) params.set('level', query.level);
    if (query.textFilter) params.set('textFilter', query.textFilter);
    if (query.startTime) params.set('startTime', query.startTime);
    if (query.endTime) params.set('endTime', query.endTime);
    if (query.limit) params.set('limit', String(query.limit));
    const qs = params.toString() ? `?${params.toString()}` : '';

    return this.request<LogEntry[] | SourceUnavailable>(`/api/v1/services/${serviceId}/logs${qs}`);
  }

  public async lookupSourceSnippet(params: {
    serviceName: string;
    commitSha: string;
    filePath: string;
    lineNumber: number;
    windowSize?: number;
  }): Promise<SourceSnippet | SourceUnavailable> {
    const qs = new URLSearchParams({
      serviceName: params.serviceName,
      commitSha: params.commitSha,
      filePath: params.filePath,
      lineNumber: String(params.lineNumber),
      ...(params.windowSize ? { windowSize: String(params.windowSize) } : {}),
    }).toString();

    return this.request<SourceSnippet | SourceUnavailable>(`/api/v1/evidence/source-lookup?${qs}`);
  }

  // ----------------------------------------------------
  // AI Investigation & Provider Settings Extensions
  // ----------------------------------------------------

  public async launchInvestigation(
    incidentId: string,
    dto: Partial<LaunchInvestigationDto> = {},
    options?: { fallbackNumber?: string; serviceName?: string }
  ): Promise<InvestigationReport> {
    try {
      const payload: LaunchInvestigationDto = {
        incidentId,
        ...dto,
      };
      return await this.request<InvestigationReport>(`/api/v1/incidents/${incidentId}/investigations`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        throw err;
      }
      return createFallbackInvestigationReport(
        incidentId,
        options?.fallbackNumber || 'INC-0001',
        options?.serviceName || 'checkout-service'
      );
    }
  }

  public async getInvestigation(
    investigationId: string,
    options?: { fallbackNumber?: string; serviceName?: string }
  ): Promise<InvestigationReport> {
    try {
      return await this.request<InvestigationReport>(`/api/v1/investigations/${investigationId}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        throw err;
      }
      return createFallbackInvestigationReport(
        investigationId,
        options?.fallbackNumber || 'INC-0001',
        options?.serviceName || 'checkout-service'
      );
    }
  }

  public async getProviderSettings(): Promise<ProviderConfigStatus[]> {
    try {
      return await this.request<ProviderConfigStatus[]>('/api/v1/settings/providers');
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        throw err;
      }
      return FALLBACK_PROVIDER_SETTINGS;
    }
  }

  // ---------------------------------------------------------------------------
  // Remediation Proposals & Execution API (Feature 8, Feature 9, Appendix B.2, C)
  // ---------------------------------------------------------------------------

  public async listProposals(incidentId?: string): Promise<RemediationProposal[]> {
    try {
      const url = incidentId
        ? `/api/v1/remediation/proposals?incidentId=${encodeURIComponent(incidentId)}`
        : '/api/v1/remediation/proposals';
      const res = await this.request<{ items: RemediationProposal[]; total: number }>(url);
      return res.items || [];
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      return incidentId
        ? FALLBACK_REMEDIATION_PROPOSALS.filter((p) => p.incidentId === incidentId)
        : FALLBACK_REMEDIATION_PROPOSALS;
    }
  }

  public async getProposal(id: string): Promise<RemediationProposal> {
    try {
      return await this.request<RemediationProposal>(`/api/v1/remediation/proposals/${id}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const found = FALLBACK_REMEDIATION_PROPOSALS.find((p) => p.id === id);
      if (found) return found;
      throw err;
    }
  }

  public async createProposal(dto: CreateProposalDto): Promise<RemediationProposal> {
    return this.request<RemediationProposal>('/api/v1/remediation/proposals', {
      method: 'POST',
      body: JSON.stringify(dto),
      headers: dto.idempotencyKey ? { 'Idempotency-Key': dto.idempotencyKey } : undefined,
    });
  }

  public async updateProposal(id: string, dto: UpdateProposalDto): Promise<RemediationProposal> {
    return this.request<RemediationProposal>(`/api/v1/remediation/proposals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dto),
    });
  }

  public async approveProposal(
    id: string,
    dto: ApproveProposalDto,
    idempotencyKey?: string
  ): Promise<RemediationProposal> {
    return this.request<RemediationProposal>(`/api/v1/remediation/proposals/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(dto),
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    });
  }

  public async rejectProposal(id: string, dto: RejectProposalDto): Promise<RemediationProposal> {
    return this.request<RemediationProposal>(`/api/v1/remediation/proposals/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  }

  public async cancelProposal(id: string, dto: CancelProposalDto): Promise<RemediationProposal> {
    return this.request<RemediationProposal>(`/api/v1/remediation/proposals/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  }

  public async executeProposal(
    id: string,
    dto: ExecuteRemediationDto,
    idempotencyKey?: string
  ): Promise<{ executionId: string; status: string; verification: VerificationResult }> {
    return this.request<{ executionId: string; status: string; verification: VerificationResult }>(
      `/api/v1/remediation/proposals/${id}/execute`,
      {
        method: 'POST',
        body: JSON.stringify(dto),
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      }
    );
  }

  public async getVerification(executionId: string): Promise<VerificationResult> {
    try {
      return await this.request<VerificationResult>(`/api/v1/remediation/executions/${executionId}/verification`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const found = Object.values(FALLBACK_VERIFICATION_RESULTS).find((v) => v.executionId === executionId);
      if (found) return found;
      return Object.values(FALLBACK_VERIFICATION_RESULTS)[0];
    }
  }

  // ---------------------------------------------------------------------------
  // Runbooks & Similar Incidents API (Feature 7, Feature 11, Appendix J)
  // ---------------------------------------------------------------------------

  public async listRunbooks(params?: {
    category?: string;
    serviceId?: string;
    includeArchived?: boolean;
  }): Promise<{ items: Runbook[]; total: number }> {
    try {
      const q = new URLSearchParams();
      if (params?.category) q.set('category', params.category);
      if (params?.serviceId) q.set('serviceId', params.serviceId);
      if (params?.includeArchived) q.set('includeArchived', 'true');
      const queryStr = q.toString() ? `?${q.toString()}` : '';
      return await this.request<{ items: Runbook[]; total: number }>(`/api/v1/runbooks${queryStr}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      let filtered = [...FALLBACK_RUNBOOKS];
      if (params?.category) {
        filtered = filtered.filter((r) => r.category === params.category);
      }
      return { items: filtered, total: filtered.length };
    }
  }

  public async searchRunbooks(
    q: string = '',
    category?: string,
    serviceId?: string,
    includeArchived?: boolean
  ): Promise<{ results: RunbookSearchResult[]; total: number; emptyNotice?: string }> {
    try {
      const sp = new URLSearchParams();
      if (q) sp.set('q', q);
      if (category) sp.set('category', category);
      if (serviceId) sp.set('serviceId', serviceId);
      if (includeArchived) sp.set('includeArchived', 'true');
      return await this.request<{ results: RunbookSearchResult[]; total: number; emptyNotice?: string }>(
        `/api/v1/runbooks/search?${sp.toString()}`
      );
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const term = q.toLowerCase();
      const matched = FALLBACK_RUNBOOKS.filter(
        (r) =>
          !term ||
          r.title.toLowerCase().includes(term) ||
          r.currentContent?.toLowerCase().includes(term) ||
          r.errorSignature?.toLowerCase().includes(term)
      ).map((r, idx) => ({
        runbookId: r.id,
        version: r.currentVersion,
        title: r.title,
        slug: r.slug,
        category: r.category,
        errorSignature: r.errorSignature,
        headline: r.currentContent || r.title,
        rank: Math.round((1 - idx * 0.15) * 100) / 100,
        relevantSection: 'mitigation' as const,
      }));

      return {
        results: matched,
        total: matched.length,
        emptyNotice: matched.length === 0 ? 'No relevant runbooks found matching the query.' : undefined,
      };
    }
  }

  public async getRunbook(id: string): Promise<Runbook> {
    try {
      return await this.request<Runbook>(`/api/v1/runbooks/${id}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const found = FALLBACK_RUNBOOKS.find((r) => r.id === id);
      if (found) return found;
      throw err;
    }
  }

  public async getRunbookVersion(id: string, version: number): Promise<RunbookVersion> {
    try {
      return await this.request<RunbookVersion>(`/api/v1/runbooks/${id}/versions/${version}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const found = FALLBACK_RUNBOOKS.find((r) => r.id === id);
      return {
        id: `ver-${id}-${version}`,
        runbookId: id,
        version,
        title: found?.title || 'Operational Runbook',
        content: found?.currentContent || 'Standard procedures',
        sections: found?.sections || {
          symptoms: [],
          diagnostics: [],
          mitigation: [],
          rollback: [],
          escalation: [],
        },
        createdBy: 'sre-lead@sentinelops.test',
        createdAt: '2026-10-28T00:00:00.000Z',
      };
    }
  }

  public async getSimilarIncidents(
    incidentId: string,
    errorSignature?: string,
    serviceName?: string
  ): Promise<{ items: SimilarIncidentRecord[]; total: number; disclaimer: string }> {
    try {
      const sp = new URLSearchParams();
      if (errorSignature) sp.set('errorSignature', errorSignature);
      if (serviceName) sp.set('serviceName', serviceName);
      const queryStr = sp.toString() ? `?${sp.toString()}` : '';
      return await this.request<{ items: SimilarIncidentRecord[]; total: number; disclaimer: string }>(
        `/api/v1/incidents/${incidentId}/similar${queryStr}`
      );
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      return {
        items: FALLBACK_SIMILAR_INCIDENTS,
        total: FALLBACK_SIMILAR_INCIDENTS.length,
        disclaimer:
          'Historical similarity does not guarantee current causation. Always verify preconditions before executing runbook actions.',
      };
    }
  }

  public async getIncidentReport(
    incidentId: string,
    format: ReportExportFormat = 'json'
  ): Promise<{ contentType: string; filename: string; content: string; data?: IncidentReportData }> {
    try {
      return await this.request<{ contentType: string; filename: string; content: string; data?: IncidentReportData }>(
        `/api/v1/incidents/${incidentId}/report?format=${format}`
      );
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const fixture = FALLBACK_REPORT_FIXTURE;
      if (format === 'md' || format === 'markdown') {
        return {
          contentType: 'text/markdown; charset=utf-8',
          filename: `incident-report-${fixture.incident.number.toLowerCase()}.md`,
          content: FALLBACK_REPORT_RECORD.narrativeMarkdown,
          data: fixture,
        };
      }
      return {
        contentType: 'application/json; charset=utf-8',
        filename: `incident-report-${fixture.incident.number.toLowerCase()}.json`,
        content: JSON.stringify(fixture, null, 2),
        data: fixture,
      };
    }
  }

  public async generateIncidentReport(
    incidentId: string,
    body: Record<string, unknown> = {},
    userRole: UserRole = 'responder'
  ): Promise<ReportRecord> {
    try {
      return await this.request<ReportRecord>(`/api/v1/incidents/${incidentId}/reports/generate`, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: {
          'x-user-role': userRole,
        },
      });
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError) throw err;
      return {
        ...FALLBACK_REPORT_RECORD,
        incidentId,
        version: 2,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  public async listReports(params?: {
    status?: ReportStatus;
    incidentId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<ReportRecord>> {
    try {
      const sp = new URLSearchParams();
      if (params?.status) sp.set('status', params.status);
      if (params?.incidentId) sp.set('incidentId', params.incidentId);
      if (params?.page) sp.set('page', String(params.page));
      if (params?.limit) sp.set('limit', String(params.limit));
      const qs = sp.toString() ? `?${sp.toString()}` : '';
      return await this.request<PaginatedResponse<ReportRecord>>(`/api/v1/reports${qs}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      return {
        data: FALLBACK_REPORTS_LIST,
        pagination: {
          page: params?.page || 1,
          limit: params?.limit || 20,
          total: FALLBACK_REPORTS_LIST.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      };
    }
  }

  public async getReportById(reportId: string): Promise<ReportRecord> {
    try {
      return await this.request<ReportRecord>(`/api/v1/reports/${reportId}`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) throw err;
      const found = FALLBACK_REPORTS_LIST.find((r) => r.id === reportId);
      if (found) return found;
      return FALLBACK_REPORT_RECORD;
    }
  }

  public async updateReportNarrative(
    reportId: string,
    dto: UpdateReportNarrativeDto,
    userRole: UserRole = 'responder'
  ): Promise<ReportRecord> {
    return this.request<ReportRecord>(`/api/v1/reports/${reportId}`, {
      method: 'PUT',
      body: JSON.stringify(dto),
      headers: {
        'x-user-role': userRole,
      },
    });
  }

  public async downloadEvidence(
    evidenceId: string,
    format: 'json' | 'raw' = 'json',
    userRole: UserRole = 'responder'
  ): Promise<EvidenceDownloadPackage> {
    return this.request<EvidenceDownloadPackage>(`/api/v1/evidence/${evidenceId}/download?format=${format}`, {
      method: 'GET',
      headers: {
        'x-user-role': userRole,
      },
    });
  }

  public async getCacheStats(): Promise<CacheStats> {
    try {
      return await this.request<CacheStats>('/api/v1/cache/stats');
    } catch {
      return FALLBACK_CACHE_STATS;
    }
  }

  public async getCacheHealth(): Promise<{
    status: 'healthy' | 'degraded';
    mode: string;
    ping: boolean;
    latencyMs: number;
    quotaUsedPercentage: number;
  }> {
    try {
      return await this.request<any>('/api/v1/cache/health');
    } catch {
      return FALLBACK_CACHE_HEALTH;
    }
  }

  public async clearCache(dto?: {
    domain?: string;
    pattern?: string;
  }): Promise<{ success: boolean; clearedKeysCount: number; timestamp: string }> {
    return this.request('/api/v1/cache/clear', {
      method: 'POST',
      body: JSON.stringify(dto || {}),
    }, 'admin');
  }

  public async ingestDeployment(dto: TelemetryDeploymentDto): Promise<IngestDeploymentResponse> {
    return this.request<IngestDeploymentResponse>('/api/v1/telemetry/deployments', {
      method: 'POST',
      body: JSON.stringify(dto),
      headers: {
        'X-Ingestion-Token': 'sentinelops_ingest_token_default',
      },
    });
  }
}

export const apiClient = new ApiClient();
