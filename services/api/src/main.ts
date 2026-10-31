/**
 * SentinelOps NestJS API Entry Point
 * Traceability: Spec §7, §8, §14, §15, §20, §24, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import http from 'node:http';
import { HealthService } from './health/health.service.ts';
import { IncidentsService } from './incidents/incidents.service.ts';
import { JobsService } from './jobs/jobs.service.ts';
import { JobsController } from './jobs/jobs.controller.ts';
import { ServicesCatalogService } from './services-catalog/services.service.ts';
import { AuditService } from './audit/audit.service.ts';
import { TelemetryService } from './telemetry/telemetry.service.ts';
import { TelemetryController } from './telemetry/telemetry.controller.ts';
import { GitHubWebhookService } from './webhooks/github-webhook.service.ts';
import { GitHubWebhookController } from './webhooks/github-webhook.controller.ts';
import { EvidenceModule } from './evidence/evidence.module.ts';
import { InvestigationsModule } from './investigations/investigations.module.ts';
import { SettingsModule } from './settings/settings.module.ts';
import { RunbooksService } from './runbooks/runbooks.service.ts';
import { RunbooksController, SimilarIncidentsController } from './runbooks/runbooks.controller.ts';
import { RemediationService } from './remediation/remediation.service.ts';
import { SimulatedExecutor } from './remediation/simulated-executor.service.ts';
import { DemoExecutor } from './remediation/demo-executor.service.ts';
import { VerificationService } from './remediation/verification.service.ts';
import { RemediationController } from './remediation/remediation.controller.ts';
import { ReportsService } from './reports/reports.service.ts';
import { ReportsController } from './reports/reports.controller.ts';
import { CacheService } from './cache/cache.service.ts';
import { RateLimiterService } from './cache/rate-limiter.service.ts';
import { CacheController } from './cache/cache.controller.ts';
import { authControllerInstance } from './auth/auth.controller.ts';
import { authGuardInstance, type RequestWithUser } from './auth/auth.guard.ts';
import { IdempotencyInterceptor } from './common/interceptors/idempotency.interceptor.ts';
import { ProblemDetailsError } from './common/filters/problem-details-exception.filter.ts';

export interface AppServerOptions {
  port?: number;
}

export function createApiServer() {
  const auditService = new AuditService();
  const cacheService = new CacheService();
  const rateLimiterService = new RateLimiterService(cacheService);
  const cacheController = new CacheController(cacheService);
  const healthService = new HealthService();
  const incidentsService = new IncidentsService();
  const jobsService = new JobsService();
  const jobsController = new JobsController(jobsService);
  const servicesCatalogService = new ServicesCatalogService(auditService, cacheService);
  const idempotencyInterceptor = new IdempotencyInterceptor();
  const telemetryService = new TelemetryService(incidentsService, servicesCatalogService);
  const telemetryController = new TelemetryController(telemetryService);
  const githubWebhookService = new GitHubWebhookService(telemetryService, auditService);
  const githubWebhookController = new GitHubWebhookController(githubWebhookService);
  const evidenceController = EvidenceModule.createController();
  const investigationsController = InvestigationsModule.createController();
  const settingsController = SettingsModule.createController();
  const runbooksService = new RunbooksService(cacheService);
  const runbooksController = new RunbooksController(runbooksService);
  const similarIncidentsController = new SimilarIncidentsController(runbooksService);

  const simulatedExecutor = new SimulatedExecutor();
  const demoExecutor = new DemoExecutor();
  const verificationService = new VerificationService();
  const remediationService = new RemediationService(simulatedExecutor, demoExecutor, verificationService, cacheService);
  const remediationController = new RemediationController(remediationService);
  const reportsService = new ReportsService();
  const reportsController = new ReportsController(reportsService);

  const server = http.createServer(async (req, res) => {
    // Enable CORS for Next.js frontend & webhooks
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-role, Idempotency-Key, idempotency-key, X-Ingestion-Token, x-ingestion-token, X-Hub-Signature-256, x-hub-signature-256, X-GitHub-Delivery, x-github-delivery, X-GitHub-Event, x-github-event');
    res.setHeader('Access-Control-Expose-Headers', 'X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';
    const idempotencyKey = (req.headers['idempotency-key'] || req.headers['Idempotency-Key']) as string | undefined;

    const sendJson = (statusCode: number, data: unknown, isProblemDetails = false) => {
      res.writeHead(statusCode, {
        'Content-Type': isProblemDetails ? 'application/problem+json' : 'application/json',
      });
      res.end(JSON.stringify(data));
    };

    const sendProblemDetails = (err: ProblemDetailsError) => {
      sendJson(err.status, err.toResponse(), true);
    };

    const clientIp = (req.headers && req.headers['x-forwarded-for'] as string) || req.socket?.remoteAddress || '127.0.0.1';

    if (process.env.RATE_LIMIT_ENABLED !== 'false') {
      if (pathname.startsWith('/api/v1/webhooks')) {
        const rate = await rateLimiterService.checkLimit(clientIp, 'webhook_ingestion');
        res.setHeader('X-RateLimit-Limit', rate.limit);
        res.setHeader('X-RateLimit-Remaining', rate.remaining);
        res.setHeader('X-RateLimit-Reset', Math.ceil(rate.resetEpochMs / 1000));
        if (!rate.allowed) {
          res.setHeader('Retry-After', rate.retryAfterSeconds);
          sendJson(
            429,
            {
              type: 'https://sentinelops.dev/errors/rate-limit-exceeded',
              title: 'Too Many Requests',
              status: 429,
              detail: `Webhook ingestion rate limit exceeded (${rate.limit} req/min). Retry after ${rate.retryAfterSeconds} seconds.`,
              instance: pathname,
            },
            true
          );
          return;
        }
      } else if (pathname.startsWith('/api/v1/') && !pathname.startsWith('/api/v1/health')) {
        const rate = await rateLimiterService.checkLimit(clientIp, 'public_demo_api');
        res.setHeader('X-RateLimit-Limit', rate.limit);
        res.setHeader('X-RateLimit-Remaining', rate.remaining);
        res.setHeader('X-RateLimit-Reset', Math.ceil(rate.resetEpochMs / 1000));
        if (!rate.allowed) {
          res.setHeader('Retry-After', rate.retryAfterSeconds);
          sendJson(
            429,
            {
              type: 'https://sentinelops.dev/errors/rate-limit-exceeded',
              title: 'Too Many Requests',
              status: 429,
              detail: `Public demo API rate limit exceeded (${rate.limit} req/min). Retry after ${rate.retryAfterSeconds} seconds.`,
              instance: pathname,
            },
            true
          );
          return;
        }
      }
    }
    const parseRawBody = async (): Promise<{ rawBody: string; byteLength: number; json: Record<string, unknown> }> => {
      return new Promise((resolve, reject) => {
        let body = '';
        let byteLength = 0;
        req.on('data', (chunk) => {
          byteLength += chunk.length;
          body += chunk.toString();
        });
        req.on('end', () => {
          try {
            const json = body ? JSON.parse(body) : {};
            resolve({ rawBody: body, byteLength, json });
          } catch {
            resolve({ rawBody: body, byteLength, json: {} });
          }
        });
        req.on('error', reject);
      });
    };

    const parseJsonBody = async (): Promise<Record<string, unknown>> => {
      const { json } = await parseRawBody();
      return json;
    };

    try {
      // 1. Health Endpoints
      if (pathname === '/health/liveness' && method === 'GET') {
        return sendJson(200, healthService.getLiveness());
      }
      if (pathname === '/health/ping' && method === 'GET') {
        return sendJson(200, healthService.getPing());
      }
      if (pathname === '/health/readiness' && method === 'GET') {
        const readiness = await healthService.getReadiness();
        return sendJson(readiness.status === 'error' ? 503 : 200, readiness);
      }

      // 2. Authentication & User Profile Endpoints (/api/v1/me, /api/v1/users/:id/role)
      if (pathname === '/api/v1/me' && method === 'GET') {
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const me = await authControllerInstance.getMe(reqWithUser.user);
        return sendJson(200, me);
      }
      if (pathname.startsWith('/api/v1/users/') && pathname.endsWith('/role') && method === 'PATCH') {
        const targetUserId = pathname.replace('/api/v1/users/', '').replace('/role', '');
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const body = await parseJsonBody();
        const updated = await authControllerInstance.updateUserRole(
          targetUserId,
          body.role as any,
          reqWithUser.user,
        );
        return sendJson(200, updated);
      }

      // 3. Services Catalog Endpoints (/api/v1/services)
      if (pathname === '/api/v1/services' && method === 'GET') {
        const includeArchived = url.searchParams.get('includeArchived') === 'true';
        const tier = url.searchParams.get('tier') as any || undefined;
        const services = await servicesCatalogService.getServices(includeArchived, tier);
        return sendJson(200, services);
      }
      if (pathname === '/api/v1/services' && method === 'POST') {
        const body = await parseJsonBody();
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const created = await servicesCatalogService.createService(body as any, reqWithUser.user?.email || 'admin@sentinelops.test');
        return sendJson(201, created);
      }
      // Service Metrics Query (/api/v1/services/:id/metrics)
      if (pathname.startsWith('/api/v1/services/') && pathname.endsWith('/metrics') && method === 'GET') {
        const id = pathname.replace('/api/v1/services/', '').replace('/metrics', '');
        const query = {
          environment: (url.searchParams.get('environment') as any) || undefined,
          metricType: (url.searchParams.get('metricType') as any) || undefined,
          window: (url.searchParams.get('window') as any) || undefined,
          startTime: url.searchParams.get('startTime') || undefined,
          endTime: url.searchParams.get('endTime') || undefined,
          stepSeconds: url.searchParams.get('stepSeconds') || undefined,
        };
        const metrics = await evidenceController.getServiceMetrics(id, query);
        return sendJson(200, metrics);
      }

      // Service Logs Query (/api/v1/services/:id/logs)
      if (pathname.startsWith('/api/v1/services/') && pathname.endsWith('/logs') && method === 'GET') {
        const id = pathname.replace('/api/v1/services/', '').replace('/logs', '');
        const query = {
          environment: (url.searchParams.get('environment') as any) || undefined,
          level: (url.searchParams.get('level') as any) || undefined,
          textFilter: url.searchParams.get('textFilter') || undefined,
          startTime: url.searchParams.get('startTime') || undefined,
          endTime: url.searchParams.get('endTime') || undefined,
          limit: url.searchParams.get('limit') || undefined,
        };
        const logs = await evidenceController.getServiceLogs(id, query);
        return sendJson(200, logs);
      }

      if (pathname.startsWith('/api/v1/services/') && method === 'GET') {
        const id = pathname.replace('/api/v1/services/', '');
        const service = await servicesCatalogService.getServiceById(id);
        return sendJson(200, service);
      }
      if (pathname.startsWith('/api/v1/services/') && method === 'PUT') {
        const id = pathname.replace('/api/v1/services/', '');
        const body = await parseJsonBody();
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const updated = await servicesCatalogService.updateService(id, body as any, reqWithUser.user?.email || 'admin@sentinelops.test');
        return sendJson(200, updated);
      }
      if (pathname.startsWith('/api/v1/services/') && method === 'DELETE') {
        const id = pathname.replace('/api/v1/services/', '');
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const archived = await servicesCatalogService.archiveService(id, reqWithUser.user?.email || 'admin@sentinelops.test');
        return sendJson(200, archived);
      }

      // 4. Incidents Endpoints (/api/v1/incidents)
      if (pathname === '/api/v1/incidents' && method === 'GET') {
        const status = url.searchParams.get('status') as any || undefined;
        const severity = url.searchParams.get('severity') as any || undefined;
        const serviceId = url.searchParams.get('serviceId') || undefined;
        const cursor = url.searchParams.get('cursor') || undefined;
        const limit = url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!, 10) : 25;
        const incidents = await incidentsService.getIncidents({ status, severity, serviceId, cursor, limit });
        return sendJson(200, incidents);
      }
      if (pathname === '/api/v1/incidents' && method === 'POST') {
        const body = await parseJsonBody();

        // Idempotency check for POST
        if (idempotencyKey) {
          const cached = idempotencyInterceptor.check(idempotencyKey, body);
          if (cached) {
            return sendJson(200, cached);
          }
        }

        const incident = await incidentsService.createIncident(body as any);

        if (idempotencyKey) {
          idempotencyInterceptor.record(idempotencyKey, body, incident);
        }

        return sendJson(201, incident);
      }
      // State Machine Transition (/api/v1/incidents/:id/transition)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/transition') && method === 'POST') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/transition', '');
        const body = await parseJsonBody();

        if (idempotencyKey) {
          const cached = idempotencyInterceptor.check(idempotencyKey, body);
          if (cached) {
            return sendJson(200, cached);
          }
        }

        const transitioned = await incidentsService.transitionIncident(id, body as any);

        if (idempotencyKey) {
          idempotencyInterceptor.record(idempotencyKey, body, transitioned);
        }

        return sendJson(200, transitioned);
      }
      // Assign Incident (/api/v1/incidents/:id/assign)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/assign') && method === 'POST') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/assign', '');
        const body = await parseJsonBody();
        const assigned = await incidentsService.assignIncident(id, body as any);
        return sendJson(200, assigned);
      }
      // Incident Timeline Events (/api/v1/incidents/:id/events)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/events') && method === 'GET') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/events', '');
        const events = await incidentsService.getTimelineEvents(id);
        return sendJson(200, events);
      }
      // Incident Comments (/api/v1/incidents/:id/comments)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/comments') && method === 'POST') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/comments', '');
        const body = await parseJsonBody();
        const event = await incidentsService.addComment(id, body as any);
        return sendJson(201, event);
      }
      // Incident Reopen History (/api/v1/incidents/:id/reopens)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/reopens') && method === 'GET') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/reopens', '');
        const reopens = await incidentsService.getReopenHistory(id);
        return sendJson(200, reopens);
      }
      // Evidence Preview (/api/v1/incidents/:id/evidence-preview)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/evidence-preview') && method === 'POST') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/evidence-preview', '');
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const body = await parseJsonBody();

        if (idempotencyKey) {
          const cached = idempotencyInterceptor.check(idempotencyKey, body);
          if (cached) {
            return sendJson(200, cached);
          }
        }

        const role = reqWithUser.user?.role || 'viewer';
        const preview = await evidenceController.previewIncidentEvidence(id, role, body as any);

        if (idempotencyKey) {
          idempotencyInterceptor.record(idempotencyKey, body, preview);
        }

        return sendJson(200, preview);
      }

      // Incident Report Export (/api/v1/incidents/:id/report)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/report') && method === 'GET') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/report', '');
        const format = (url.searchParams.get('format') || 'json');
        const exportRes = reportsController.getIncidentReport(id, format);
        res.writeHead(200, {
          'Content-Type': exportRes.contentType,
          'Content-Disposition': `attachment; filename="${exportRes.filename}"`,
        });
        return res.end(typeof exportRes.data === 'string' ? exportRes.data : JSON.stringify(exportRes.data, null, 2));
      }

      // Generate Incident Report (/api/v1/incidents/:id/reports/generate)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/reports/generate') && method === 'POST') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/reports/generate', '');
        const body = await parseJsonBody();
        const role = (req.headers['x-user-role'] || 'viewer');
        const actorId = (req.headers['x-user-id'] || 'system');
        const report = reportsController.generateIncidentReport(id, body, role, actorId);
        return sendJson(201, report);
      }

      // List Incident Reports (/api/v1/incidents/:id/reports)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/reports') && method === 'GET') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/reports', '');
        const page = parseInt(url.searchParams.get('page') || '1', 10);
        const limit = parseInt(url.searchParams.get('limit') || '20', 10);
        const reports = reportsController.listIncidentReports(id, page, limit);
        return sendJson(200, reports);
      }

      // Single Incident Retrieval (/api/v1/incidents/:id)
      if (pathname.startsWith('/api/v1/incidents/') && method === 'GET') {
        const id = pathname.replace('/api/v1/incidents/', '');
        const incident = await incidentsService.getIncidentById(id);
        return sendJson(200, incident);
      }
      // Update Incident Metadata (/api/v1/incidents/:id)
      if (pathname.startsWith('/api/v1/incidents/') && method === 'PATCH') {
        const id = pathname.replace('/api/v1/incidents/', '');
        const body = await parseJsonBody();
        const updated = await incidentsService.updateIncident(id, body as any);
        return sendJson(200, updated);
      }
      // Soft Delete Incident (/api/v1/incidents/:id)
      if (pathname.startsWith('/api/v1/incidents/') && method === 'DELETE') {
        const id = pathname.replace('/api/v1/incidents/', '');
        const archived = await incidentsService.archiveIncident(id);
        return sendJson(200, archived);
      }

      // 5. Telemetry Ingestion Endpoints (/api/v1/telemetry/*)
      if (pathname === '/api/v1/telemetry/logs' && method === 'POST') {
        const token = (req.headers['x-ingestion-token'] || req.headers['X-Ingestion-Token']) as string | undefined;
        const { byteLength, json } = await parseRawBody();
        const result = await telemetryController.handleIngestLogs(json as any, token, byteLength);
        return sendJson(200, result);
      }

      if (pathname === '/api/v1/telemetry/alerts' && method === 'POST') {
        const token = (req.headers['x-ingestion-token'] || req.headers['X-Ingestion-Token']) as string | undefined;
        const { json } = await parseRawBody();
        const result = await telemetryController.handleIngestAlert(json as any, token);
        return sendJson(200, result);
      }

      if (pathname === '/api/v1/telemetry/deployments' && method === 'POST') {
        const token = (req.headers['x-ingestion-token'] || req.headers['X-Ingestion-Token']) as string | undefined;
        const { json } = await parseRawBody();
        const result = await telemetryController.handleIngestDeployment(json as any, token);
        return sendJson(200, result);
      }

      // 6. GitHub App Webhooks (/api/v1/webhooks/github, /webhooks/github)
      if ((pathname === '/api/v1/webhooks/github' || pathname === '/webhooks/github') && method === 'POST') {
        const signature = (req.headers['x-hub-signature-256'] || req.headers['X-Hub-Signature-256']) as string | undefined;
        const deliveryId = (req.headers['x-github-delivery'] || req.headers['X-GitHub-Delivery']) as string | undefined;
        const eventType = (req.headers['x-github-event'] || req.headers['X-GitHub-Event']) as string | undefined;
        const { rawBody } = await parseRawBody();
        const result = await githubWebhookController.handleWebhook(rawBody, signature, deliveryId, eventType);
        return sendJson(200, result);
      }

      // Evidence Source Lookup (/api/v1/evidence/source-lookup)
      if (pathname === '/api/v1/evidence/source-lookup' && method === 'GET') {
        const query = {
          serviceName: url.searchParams.get('serviceName') || '',
          commitSha: url.searchParams.get('commitSha') || '',
          filePath: url.searchParams.get('filePath') || '',
          lineNumber: url.searchParams.get('lineNumber') || '',
          windowSize: url.searchParams.get('windowSize') || undefined,
        };
        const snippet = await evidenceController.lookupSourceSnippet(query);
        return sendJson(200, snippet);
      }

      // Launch Investigation (/api/v1/incidents/:id/investigations)
      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/investigations') && method === 'POST') {
        const id = pathname.replace('/api/v1/incidents/', '').replace('/investigations', '');
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const body = (await parseJsonBody()) as { evidencePackage?: any };
        const role = reqWithUser.user?.role || (req.headers['x-user-role'] as string) || 'viewer';
        const result = await investigationsController.launchInvestigation(id, body, role);
        return sendJson(201, result);
      }

      // Get Investigation (/api/v1/investigations/:id)
      if (pathname.startsWith('/api/v1/investigations/') && method === 'GET') {
        const id = pathname.replace('/api/v1/investigations/', '');
        const result = investigationsController.getInvestigation(id);
        return sendJson(200, result);
      }

      // Settings Endpoints (/api/v1/settings/providers)
      if (pathname === '/api/v1/settings/providers' && method === 'GET') {
        const reqWithUser = req as RequestWithUser;
        await authGuardInstance.canActivate(reqWithUser);
        const role = reqWithUser.user?.role || (req.headers['x-user-role'] as string) || 'viewer';
        const result = settingsController.getProviderStatuses(role);
        return sendJson(200, result);
      }

      // 7. Jobs Endpoints (/api/v1/jobs)
      // List jobs with query params (status, type, incidentId, limit)
      if (pathname === '/api/v1/jobs' && method === 'GET') {
        const query = {
          status: url.searchParams.get('status') || undefined,
          type: url.searchParams.get('type') || undefined,
          incidentId: url.searchParams.get('incidentId') || undefined,
          limit: url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit'), 10) : undefined,
        };
        const jobs = await jobsController.getAll(query);
        return sendJson(200, jobs);
      }

      // Enqueue job (POST /api/v1/jobs) - Operator / Admin only
      if (pathname === '/api/v1/jobs' && method === 'POST') {
        const reqWithUser = req;
        await authGuardInstance.canActivate(reqWithUser);
        const role = reqWithUser.user?.role || req.headers['x-user-role'] || 'viewer';
        const body = await parseJsonBody();
        const key = idempotencyKey || body.idempotencyKey;
        if (key) {
          body.idempotencyKey = key;
        }
        const createdJob = await jobsController.enqueue(body, role);
        return sendJson(201, createdJob);
      }

      // Job Events Timeline (/api/v1/jobs/:id/events)
      if (pathname.startsWith('/api/v1/jobs/') && pathname.endsWith('/events') && method === 'GET') {
        const id = pathname.replace('/api/v1/jobs/', '').replace('/events', '');
        const events = await jobsController.getEvents(id);
        return sendJson(200, events);
      }

      // Job SSE Event Stream (/api/v1/jobs/:id/stream)
      if (pathname.startsWith('/api/v1/jobs/') && pathname.endsWith('/stream') && method === 'GET') {
        const id = pathname.replace('/api/v1/jobs/', '').replace('/stream', '');
        const job = await jobsController.getOne(id);
        const events = await jobsController.getEvents(id);

        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no',
        });

        // Write initial job status event and existing history
        res.write('event: job.status\ndata: ' + JSON.stringify({ status: job.status, attempts: job.attempts }) + '\n\n');
        for (const ev of events) {
          res.write('id: ' + ev.sequenceNumber + '\nevent: ' + ev.eventType + '\ndata: ' + JSON.stringify(ev.payload) + '\n\n');
        }

        // 15s heartbeat comment to prevent proxy timeouts
        const heartbeatInterval = setInterval(() => {
          if (!res.writableEnded) {
            res.write(': heartbeat\n\n');
          }
        }, 15000);

        req.on('close', () => {
          clearInterval(heartbeatInterval);
        });

        return;
      }

      // Cancel Job (/api/v1/jobs/:id/cancel) - Operator / Admin only
      if (pathname.startsWith('/api/v1/jobs/') && pathname.endsWith('/cancel') && method === 'POST') {
        const id = pathname.replace('/api/v1/jobs/', '').replace('/cancel', '');
        const reqWithUser = req;
        await authGuardInstance.canActivate(reqWithUser);
        const role = reqWithUser.user?.role || req.headers['x-user-role'] || 'viewer';
        const body = await parseJsonBody();
        const cancelled = await jobsController.cancel(id, body, role);
        return sendJson(200, cancelled);
      }

      // Single Job Lookup (/api/v1/jobs/:id)
      if (pathname.startsWith('/api/v1/jobs/') && method === 'GET') {
        const id = pathname.replace('/api/v1/jobs/', '');
        const job = await jobsController.getOne(id);
        return sendJson(200, job);
      }

      // 9. Runbooks & Similar Incidents Endpoints
      if (pathname === '/api/v1/runbooks/search' && method === 'GET') {
        const q = url.searchParams.get('q') || '';
        const category = url.searchParams.get('category') || undefined;
        const serviceId = url.searchParams.get('serviceId') || undefined;
        const includeArchived = url.searchParams.get('includeArchived') || undefined;
        const result = runbooksController.searchRunbooks(q, category as any, serviceId, includeArchived);
        return sendJson(200, result);
      }

      if (pathname.startsWith('/api/v1/incidents/') && pathname.endsWith('/similar') && method === 'GET') {
        const incidentId = pathname.replace('/api/v1/incidents/', '').replace('/similar', '');
        const errorSignature = url.searchParams.get('errorSignature') || undefined;
        const serviceName = url.searchParams.get('serviceName') || undefined;
        const limit = url.searchParams.get('limit') || undefined;
        const result = similarIncidentsController.findSimilarIncidents(incidentId, errorSignature, serviceName, limit);
        return sendJson(200, result);
      }

      if (pathname.startsWith('/api/v1/runbooks/') && pathname.includes('/versions/') && method === 'GET') {
        const parts = pathname.replace('/api/v1/runbooks/', '').split('/versions/');
        const runbookId = parts[0];
        const versionNum = parseInt(parts[1], 10);
        const version = runbooksController.getRunbookVersion(runbookId, versionNum);
        return sendJson(200, version);
      }

      if (pathname.startsWith('/api/v1/runbooks/') && method === 'GET') {
        const runbookId = pathname.replace('/api/v1/runbooks/', '');
        const runbook = runbooksController.getRunbook(runbookId);
        return sendJson(200, runbook);
      }

      if (pathname.startsWith('/api/v1/runbooks/') && method === 'PUT') {
        const runbookId = pathname.replace('/api/v1/runbooks/', '');
        const body = await parseJsonBody();
        const updated = runbooksController.updateRunbook(runbookId, body as any, req as any);
        return sendJson(200, updated);
      }

      if (pathname.startsWith('/api/v1/runbooks/') && method === 'DELETE') {
        const runbookId = pathname.replace('/api/v1/runbooks/', '');
        const archived = runbooksController.archiveRunbook(runbookId, req as any);
        return sendJson(200, archived);
      }

      if (pathname === '/api/v1/runbooks' && method === 'GET') {
        const category = url.searchParams.get('category') || undefined;
        const serviceId = url.searchParams.get('serviceId') || undefined;
        const includeArchived = url.searchParams.get('includeArchived') || undefined;
        const result = runbooksController.listRunbooks(category as any, serviceId, includeArchived);
        return sendJson(200, result);
      }

      if (pathname === '/api/v1/runbooks' && method === 'POST') {
        const body = await parseJsonBody();
        const created = runbooksController.createRunbook(body as any, req as any);
        return sendJson(201, created);
      }

      // 10. Remediation Proposals & Execution Endpoints
      if (pathname.startsWith('/api/v1/remediation/executions/') && pathname.endsWith('/verification') && method === 'GET') {
        const executionId = pathname.replace('/api/v1/remediation/executions/', '').replace('/verification', '');
        const verification = remediationController.getVerification(executionId);
        return sendJson(200, verification);
      }

      if (pathname.startsWith('/api/v1/remediation/proposals/') && pathname.endsWith('/approve') && method === 'POST') {
        const proposalId = pathname.replace('/api/v1/remediation/proposals/', '').replace('/approve', '');
        const body = await parseJsonBody();
        const approved = remediationController.approveProposal(proposalId, body as any, idempotencyKey, req as any);
        return sendJson(200, approved);
      }

      if (pathname.startsWith('/api/v1/remediation/proposals/') && pathname.endsWith('/reject') && method === 'POST') {
        const proposalId = pathname.replace('/api/v1/remediation/proposals/', '').replace('/reject', '');
        const body = await parseJsonBody();
        const rejected = remediationController.rejectProposal(proposalId, body as any, req as any);
        return sendJson(200, rejected);
      }

      if (pathname.startsWith('/api/v1/remediation/proposals/') && pathname.endsWith('/cancel') && method === 'POST') {
        const proposalId = pathname.replace('/api/v1/remediation/proposals/', '').replace('/cancel', '');
        const body = await parseJsonBody();
        const cancelled = remediationController.cancelProposal(proposalId, body as any, req as any);
        return sendJson(200, cancelled);
      }

      if (pathname.startsWith('/api/v1/remediation/proposals/') && pathname.endsWith('/execute') && method === 'POST') {
        const proposalId = pathname.replace('/api/v1/remediation/proposals/', '').replace('/execute', '');
        const body = await parseJsonBody();
        const executed = await remediationController.executeProposal(proposalId, body as any, idempotencyKey, req as any);
        return sendJson(200, executed);
      }

      if (pathname.startsWith('/api/v1/remediation/proposals/') && method === 'PUT') {
        const proposalId = pathname.replace('/api/v1/remediation/proposals/', '');
        const body = await parseJsonBody();
        const updated = remediationController.updateProposal(proposalId, body as any, req as any);
        return sendJson(200, updated);
      }

      if (pathname.startsWith('/api/v1/remediation/proposals/') && method === 'GET') {
        const proposalId = pathname.replace('/api/v1/remediation/proposals/', '');
        const proposal = remediationController.getProposal(proposalId);
        return sendJson(200, proposal);
      }

      if (pathname === '/api/v1/remediation/proposals' && method === 'GET') {
        const incidentId = url.searchParams.get('incidentId') || undefined;
        const proposals = remediationController.listProposals(incidentId);
        return sendJson(200, proposals);
      }

      if (pathname === '/api/v1/remediation/proposals' && method === 'POST') {
        const body = await parseJsonBody();
        const created = remediationController.createProposal(body as any, req as any);
        return sendJson(201, created);
      }

      // 8. Audit Logs (/api/v1/audit-logs)
      if (pathname === '/api/v1/audit-logs' && method === 'GET') {
        const logs = await auditService.getAuditLogs();
        return sendJson(200, logs);
      }

      // Cache Diagnostics and Clearing (/api/v1/cache)
      if (pathname === '/api/v1/cache/stats' && method === 'GET') {
        return sendJson(200, cacheController.getStats());
      }

      if (pathname === '/api/v1/cache/health' && method === 'GET') {
        const health = await cacheController.getHealth();
        return sendJson(200, health);
      }

      if (pathname === '/api/v1/cache/clear' && method === 'POST') {
        const role = (req.headers['x-user-role'] as string) || 'viewer';
        const body = await parseJsonBody();
        const cleared = await cacheController.clearCache(body as any, role);
        return sendJson(200, cleared);
      }

      // Route Not Found (RFC 7807)
      sendJson(
        404,
        {
          type: 'https://sentinelops.dev/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: `Cannot ${method} ${pathname}`,
          instance: pathname,
        },
        true
      );
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsError) {
        return sendProblemDetails(err);
      }
      const message = err instanceof Error ? err.message : 'Internal Server Error';
      sendJson(
        500,
        {
          type: 'https://sentinelops.dev/errors/500',
          title: 'Internal Server Error',
          status: 500,
          detail: message,
          instance: pathname,
        },
        true
      );
    }
  });

  return server;
}

export async function bootstrap(options: AppServerOptions = {}) {
  // Enforce server-side remediation mode lock (ADR-006)
  const remediationMode = (process.env.REMEDIATION_EXECUTION_MODE || 'simulate').toLowerCase();
  if (remediationMode !== 'simulate' && remediationMode !== 'demo') {
    throw new Error(`Invalid REMEDIATION_EXECUTION_MODE: '${remediationMode}'. Only 'simulate' or 'demo' are permitted by architectural contract ADR-006.`);
  }

  const port = options.port || (process.env.PORT ? parseInt(process.env.PORT, 10) : 3001);
  const server = createApiServer();

  server.listen(port, () => {
    const profile = process.env.DEMO_EXECUTION_PROFILE || 'hosted_fixture';
    console.log(`[SentinelOps API] Server listening on port ${port} (Profile: ${profile})`);
  });

  return server;
}

// Auto-run if executed directly
if (process.argv[1] && process.argv[1].endsWith('main.ts')) {
  bootstrap().catch((err) => {
    console.error('[SentinelOps API] Fatal bootstrap error:', err);
    process.exit(1);
  });
}
