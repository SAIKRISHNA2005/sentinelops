/**
 * SentinelOps Strongly Typed API Client
 * Traceability: Spec §8, §9, §10, Appendix Q.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import type {
  IncidentSummary,
  IncidentDetail,
  CreateIncidentDto,
  UpdateIncidentDto,
  TransitionIncidentDto,
  AssignIncidentDto,
  CreateIncidentCommentDto,
  IncidentTimelineEvent,
  IncidentReopenRecord,
  JobRecord,
  EnqueueJobDto,
  ServiceSummary,
  ServiceDetail,
  AuditEvent,
  HealthCheckResponse,
  ApiErrorResponse,
  UserRole,
} from './contracts';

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

  public async getJobs(): Promise<JobRecord[]> {
    return this.request<JobRecord[]>('/api/v1/jobs');
  }

  public async getJob(id: string): Promise<JobRecord> {
    return this.request<JobRecord>(`/api/v1/jobs/${id}`);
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
}
