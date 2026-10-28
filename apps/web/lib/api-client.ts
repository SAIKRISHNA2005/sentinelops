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
  JobRecord,
  EnqueueJobDto,
  ServiceSummary,
  AuditEvent,
  HealthCheckResponse,
  ApiErrorResponse,
  UserRole,
} from './contracts.ts';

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
    super(res.detail || res.title);
    this.name = 'ProblemDetailsClientError';
    this.status = res.status;
    this.type = res.type;
    this.title = res.title;
    this.detail = res.detail;
    this.instance = res.instance;
    this.invalidParams = res.invalidParams;
    this.isConflict = res.status === 409;
    this.isForbidden = res.status === 403;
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

  constructor(config: ApiClientConfig = {}) {
    this.baseUrl = config.baseUrl || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
    this.fetchFn = config.fetchFn || globalThis.fetch;
    this.defaultRole = config.defaultRole || 'viewer';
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
      throw new Error(`Network failure connecting to API at ${url}: ${err instanceof Error ? err.message : String(err)}`);
    }

    if (!res.ok) {
      let errorBody: ApiErrorResponse;
      try {
        errorBody = await res.json();
      } catch {
        errorBody = {
          type: 'https://sentinelops.dev/errors/http',
          title: res.statusText,
          status: res.status,
          detail: `HTTP request failed with status ${res.status}`,
          instance: path,
        };
      }
      throw new ProblemDetailsClientError(errorBody);
    }

    return res.json() as Promise<T>;
  }

  // --- Health Endpoints ---
  public async checkPing(): Promise<{ status: string; profile: string; timestamp: string }> {
    return this.request<{ status: string; profile: string; timestamp: string }>('/health/ping');
  }

  public async checkReadiness(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>('/health/readiness');
  }

  // --- Incidents Endpoints ---
  public async getIncidents(): Promise<IncidentSummary[]> {
    return this.request<IncidentSummary[]>('/api/v1/incidents');
  }

  public async getIncidentById(id: string): Promise<IncidentDetail> {
    return this.request<IncidentDetail>(`/api/v1/incidents/${id}`);
  }

  public async createIncident(dto: CreateIncidentDto, role?: UserRole): Promise<IncidentDetail> {
    return this.request<IncidentDetail>('/api/v1/incidents', {
      method: 'POST',
      body: JSON.stringify(dto),
    }, role);
  }

  public async updateIncident(id: string, dto: UpdateIncidentDto, role?: UserRole): Promise<IncidentDetail> {
    return this.request<IncidentDetail>(`/api/v1/incidents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }, role);
  }

  public async archiveIncident(id: string, role?: UserRole): Promise<{ success: boolean; id: string }> {
    return this.request<{ success: boolean; id: string }>(`/api/v1/incidents/${id}`, {
      method: 'DELETE',
    }, role);
  }

  // --- Background Jobs Endpoints ---
  public async getJobs(): Promise<JobRecord[]> {
    return this.request<JobRecord[]>('/api/v1/jobs');
  }

  public async enqueueJob(dto: EnqueueJobDto, role?: UserRole): Promise<JobRecord> {
    return this.request<JobRecord>('/api/v1/jobs', {
      method: 'POST',
      body: JSON.stringify(dto),
    }, role);
  }

  // --- Services Catalog Endpoints ---
  public async getServices(): Promise<ServiceSummary[]> {
    return this.request<ServiceSummary[]>('/api/v1/services');
  }

  // --- Security Audit Logs Endpoints ---
  public async getAuditLogs(): Promise<AuditEvent[]> {
    return this.request<AuditEvent[]>('/api/v1/audit-logs');
  }
}

