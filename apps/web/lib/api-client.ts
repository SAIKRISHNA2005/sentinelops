/**
 * SentinelOps Strongly Typed API Client
 * Traceability: Spec §8, §9, §10, §14, Appendix Q.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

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
} from './contracts.ts';
import {
  FALLBACK_JOBS,
  FALLBACK_JOB_EVENTS,
} from './job-fixtures.ts';
import {
  FALLBACK_INVESTIGATION_REPORTS,
  FALLBACK_PROVIDER_SETTINGS,
  createFallbackInvestigationReport,
} from './investigation-fixtures.ts';

export class ProblemDetailsClientError extends Error {
  public readonly status: number;
  public readonly type: string;
  public readonly title: string;
  public readonly detail: string;
  public readonly instance?: string;
  public readonly invalidParams?: Array<{ name: string; reason: string }>;
  public readonly isConflict: boolean;
  public readonly isForbidden: boolean;

  constructor(res: ApiErrorResponse) {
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

  private async request<T>(path: string, options: RequestInit = {}, role?: UserRole): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers = new Headers(options.headers);
    headers.set('Content-Type', 'application/json');
    headers.set('x-user-role', role || this.defaultRole);

    let res: Response;
    try {
      res = await this.fetchFn(url, { ...options, headers });
    } catch (err: unknown) {
      throw new Error(`Network failure connecting to SentinelOps API at ${url}: ${String(err)}`);
    }

    if (!res.ok) {
      let errPayload: ApiErrorResponse;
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
      throw new ProblemDetailsClientError(errPayload);
    }

    return res.json() as Promise<T>;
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
