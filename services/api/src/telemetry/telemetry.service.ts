/**
 * SentinelOps Telemetry Ingestion Service
 * Handles log streaming, alert deduplication, deployment tracking,
 * batch limits, and sensitive data redaction.
 * Traceability: Spec §14, §15, Appendix E.2, E.5, F.1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import crypto from 'node:crypto';
import { Redactor } from '../../../../packages/telemetry/src/index.ts';
import type {
  IngestLogsDto,
  IngestLogsResponse,
  TelemetryAlertDto,
  IngestAlertResponse,
  TelemetryDeploymentDto,
  IngestDeploymentResponse,
  TelemetryLogLevel,
} from '../contracts.ts';
import { IncidentsService } from '../incidents/incidents.service.ts';
import { ServicesCatalogService } from '../services-catalog/services.service.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export interface RateLimiterBucket {
  count: number;
  resetAt: number;
}

export class TelemetryService {
  private static readonly MAX_BATCH_EVENTS = 500;
  private static readonly MAX_BODY_BYTES = 1048576; // 1 MB
  private static readonly RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
  private static readonly RATE_LIMIT_MAX_REQUESTS = 60; // 60 req/min

  private rateLimitBuckets: Map<string, RateLimiterBucket> = new Map();
  private processedEventIds: Set<string> = new Set();
  private activeAlertDedupeKeys: Map<string, { alertId: string; incidentId?: string; timestamp: number }> = new Map();
  private inMemoryLogs: Array<Record<string, unknown>> = [];
  private inMemoryDeployments: Array<Record<string, unknown>> = [];

  private incidentsService: IncidentsService;
  private servicesService: ServicesCatalogService;

  constructor(
    incidentsService: IncidentsService = new IncidentsService(),
    servicesService: ServicesCatalogService = new ServicesCatalogService(),
  ) {
    this.incidentsService = incidentsService;
    this.servicesService = servicesService;
  }

  /**
   * Validates ingestion token from header.
   */
  public validateIngestionToken(token?: string): void {
    const configuredToken = process.env.INGESTION_API_TOKEN || process.env.INGESTION_TOKEN || 'sentinelops_ingest_token_default';
    if (!token) {
      throw new ProblemDetailsError({
        status: 401,
        title: 'Unauthorized Ingestion Token',
        detail: 'Missing required X-Ingestion-Token header.',
      });
    }

    if (token !== configuredToken) {
      throw new ProblemDetailsError({
        status: 403,
        title: 'Forbidden Ingestion Token',
        detail: 'Invalid ingestion token supplied.',
      });
    }
  }

  /**
   * Enforces 60 req/min rate limit per token/client.
   */
  public checkRateLimit(clientId: string): void {
    const now = Date.now();
    let bucket = this.rateLimitBuckets.get(clientId);

    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 1, resetAt: now + TelemetryService.RATE_LIMIT_WINDOW_MS };
      this.rateLimitBuckets.set(clientId, bucket);
      return;
    }

    bucket.count++;
    if (bucket.count > TelemetryService.RATE_LIMIT_MAX_REQUESTS) {
      throw new ProblemDetailsError({
        status: 429,
        title: 'Too Many Requests',
        detail: `Rate limit of ${TelemetryService.RATE_LIMIT_MAX_REQUESTS} requests per minute exceeded.`,
      });
    }
  }

  /**
   * Ingests a batch of structured logs with batch limit enforcement, normalization, and redaction.
   */
  public async ingestLogs(dto: IngestLogsDto, rawPayloadByteLength: number): Promise<IngestLogsResponse> {
    if (rawPayloadByteLength > TelemetryService.MAX_BODY_BYTES) {
      throw new ProblemDetailsError({
        status: 413,
        title: 'Payload Too Large',
        detail: `Batch payload exceeds the maximum allowed body size of ${TelemetryService.MAX_BODY_BYTES} bytes.`,
      });
    }

    if (!dto || !Array.isArray(dto.events)) {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Bad Request',
        detail: 'Payload must contain an "events" array.',
      });
    }

    if (dto.events.length > TelemetryService.MAX_BATCH_EVENTS) {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Batch Size Exceeded',
        detail: `Batch size (${dto.events.length}) exceeds the maximum limit of ${TelemetryService.MAX_BATCH_EVENTS} events.`,
      });
    }

    let accepted = 0;
    let duplicate = 0;
    let rejected = 0;
    const errors: string[] = [];

    const validLevels: Set<TelemetryLogLevel> = new Set(['debug', 'info', 'warn', 'error', 'fatal']);

    for (const rawEvent of dto.events) {
      if (!rawEvent.service || !rawEvent.message) {
        rejected++;
        errors.push(`Missing service or message in log entry: ${JSON.stringify(rawEvent).slice(0, 50)}`);
        continue;
      }

      // Generate or inspect stable event hash for deduplication
      const eventHash = crypto
        .createHash('sha256')
        .update(`${rawEvent.service}:${rawEvent.timestamp || ''}:${rawEvent.message}`)
        .digest('hex');

      if (this.processedEventIds.has(eventHash)) {
        duplicate++;
        continue;
      }

      this.processedEventIds.add(eventHash);
      if (this.processedEventIds.size > 10000) {
        // Simple memory bound on set
        const first = this.processedEventIds.values().next().value;
        if (first) this.processedEventIds.delete(first);
      }

      // Redact sensitive patterns before persistence
      const sanitizedEvent = Redactor.redactObject(rawEvent) as typeof rawEvent;

      // Normalize level and timestamp
      const normalizedLevel = (sanitizedEvent.level?.toLowerCase() || 'info') as TelemetryLogLevel;
      const level = validLevels.has(normalizedLevel) ? normalizedLevel : 'info';
      const timestamp = sanitizedEvent.timestamp ? new Date(sanitizedEvent.timestamp).toISOString() : new Date().toISOString();

      const logRecord = {
        id: crypto.randomUUID(),
        service_name: sanitizedEvent.service.toLowerCase(),
        level,
        timestamp,
        message: sanitizedEvent.message,
        correlation_id: sanitizedEvent.correlationId || null,
        trace_id: sanitizedEvent.traceId || null,
        span_id: sanitizedEvent.spanId || null,
        metadata: sanitizedEvent.metadata || {},
        created_at: new Date().toISOString(),
      };

      this.inMemoryLogs.push(logRecord);
      accepted++;
    }

    return { accepted, rejected, duplicate, errors: errors.length > 0 ? errors : undefined };
  }

  /**
   * Ingests an incoming alert, normalizes it, deduplicates it, and routes to an incident.
   */
  public async ingestAlert(dto: TelemetryAlertDto): Promise<IngestAlertResponse> {
    if (!dto.ruleName || !dto.serviceName || !dto.severity) {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Bad Request',
        detail: 'Alert requires ruleName, serviceName, and severity.',
      });
    }

    const sanitizedAlert = Redactor.redactObject(dto) as TelemetryAlertDto;
    const serviceName = sanitizedAlert.serviceName.toLowerCase();
    const dedupeKey = sanitizedAlert.deduplicationKey || `${serviceName}:${sanitizedAlert.ruleName}:${sanitizedAlert.severity}`;

    // 1. Check deduplication cache
    const existingDedupe = this.activeAlertDedupeKeys.get(dedupeKey);
    const now = Date.now();
    if (existingDedupe && now - existingDedupe.timestamp < 300000) { // 5-minute dedupe window
      return {
        accepted: 1,
        action: 'deduplicated',
        alertId: existingDedupe.alertId,
        incidentId: existingDedupe.incidentId,
      };
    }

    const alertId = crypto.randomUUID();

    // 2. Resolve service ID
    let serviceId = crypto.randomUUID();
    const services = await this.servicesService.getServices();
    const matchedService = services.find((s) => s.name.toLowerCase() === serviceName || s.id === serviceName);
    if (matchedService) {
      serviceId = matchedService.id;
    }

    // 3. Check for active incident for this service
    const activeIncidents = await this.incidentsService.getIncidents();
    const activeIncident = activeIncidents.find(
      (inc) => inc.status !== 'resolved' && (inc.serviceId === serviceId || inc.title.toLowerCase().includes(serviceName)),
    );

    if (activeIncident) {
      // Link to existing active incident and append timeline note
      await this.incidentsService.addComment(
        activeIncident.id,
        {
          comment: `[Alert Ingested] ${sanitizedAlert.ruleName} (${sanitizedAlert.severity}): ${sanitizedAlert.summary || 'Triggered alert threshold'}`,
        },
        'system',
        'Telemetry Ingestion',
      );

      this.activeAlertDedupeKeys.set(dedupeKey, {
        alertId,
        incidentId: activeIncident.id,
        timestamp: now,
      });

      return {
        accepted: 1,
        action: 'linked',
        alertId,
        incidentId: activeIncident.id,
        incidentNumber: activeIncident.incidentNumber,
      };
    }

    // 4. No active incident: create new incident
    const newIncident = await this.incidentsService.createIncident({
      title: `[Alert] ${sanitizedAlert.ruleName} on ${serviceName}`,
      description: sanitizedAlert.summary || `Automated alert triggered from ${sanitizedAlert.source || 'telemetry'}`,
      severity: sanitizedAlert.severity,
      environment: 'production',
      serviceId,
    });

    this.activeAlertDedupeKeys.set(dedupeKey, {
      alertId,
      incidentId: newIncident.id,
      timestamp: now,
    });

    return {
      accepted: 1,
      action: 'created',
      alertId,
      incidentId: newIncident.id,
      incidentNumber: newIncident.incidentNumber,
    };
  }

  /**
   * Ingests deployment events and correlates to active incident timelines.
   */
  public async ingestDeployment(dto: TelemetryDeploymentDto): Promise<IngestDeploymentResponse> {
    if (!dto.serviceName || !dto.version || !dto.commitSha) {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Bad Request',
        detail: 'Deployment requires serviceName, version, and commitSha.',
      });
    }

    const sanitizedDeployment = Redactor.redactObject(dto) as TelemetryDeploymentDto;
    const deploymentId = crypto.randomUUID();
    const serviceName = sanitizedDeployment.serviceName.toLowerCase();

    const deploymentRecord = {
      id: deploymentId,
      service_id: serviceName,
      environment: sanitizedDeployment.environment || 'production',
      version: sanitizedDeployment.version,
      commit_sha: sanitizedDeployment.commitSha,
      repository: sanitizedDeployment.repositoryName,
      deployed_by: sanitizedDeployment.deployedBy || 'ci/cd',
      status: sanitizedDeployment.status || 'completed',
      notes: sanitizedDeployment.notes || null,
      started_at: sanitizedDeployment.startedAt || new Date().toISOString(),
      completed_at: sanitizedDeployment.completedAt || new Date().toISOString(),
    };

    this.inMemoryDeployments.push(deploymentRecord);

    // Correlate with active incident if present
    let linkedIncidentId: string | undefined;
    const activeIncidents = await this.incidentsService.getIncidents();
    const activeIncident = activeIncidents.find(
      (inc) => inc.status !== 'resolved' && (inc.serviceId === serviceName || inc.title.toLowerCase().includes(serviceName)),
    );

    if (activeIncident) {
      linkedIncidentId = activeIncident.id;
      await this.incidentsService.addComment(
        activeIncident.id,
        {
          comment: `[Deployment Event] Version ${sanitizedDeployment.version} (${sanitizedDeployment.commitSha.slice(0, 7)}) ${sanitizedDeployment.status} in ${sanitizedDeployment.environment} by ${sanitizedDeployment.deployedBy || 'system'}`,
        },
        'system',
        'CI/CD Deployment Ingestion',
      );
    }

    return {
      id: deploymentId,
      serviceId: serviceName,
      status: sanitizedDeployment.status || 'completed',
      linkedIncidentId,
    };
  }

  /**
   * Debug queries for tests and verification.
   */
  public getIngestedLogsCount(): number {
    return this.inMemoryLogs.length;
  }

  public getDeploymentsCount(): number {
    return this.inMemoryDeployments.length;
  }
}
