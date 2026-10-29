/**
 * SentinelOps NestJS API Entry Point
 * Traceability: Spec §7, §8, §20, §24, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import http from 'node:http';
import { HealthService } from './health/health.service.ts';
import { IncidentsService } from './incidents/incidents.service.ts';
import { JobsService } from './jobs/jobs.service.ts';
import { ServicesCatalogService } from './services-catalog/services.service.ts';
import { AuditService } from './audit/audit.service.ts';
import { authControllerInstance } from './auth/auth.controller.ts';
import { authGuardInstance, type RequestWithUser } from './auth/auth.guard.ts';
import { ProblemDetailsError } from './common/filters/problem-details-exception.filter.ts';

export interface AppServerOptions {
  port?: number;
}

export function createApiServer() {
  const healthService = new HealthService();
  const incidentsService = new IncidentsService();
  const jobsService = new JobsService();
  const servicesCatalogService = new ServicesCatalogService();
  const auditService = new AuditService();

  const server = http.createServer(async (req, res) => {
    // Enable CORS for Next.js frontend
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-user-role');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    const sendJson = (statusCode: number, data: unknown, isProblemDetails = false) => {
      res.writeHead(statusCode, {
        'Content-Type': isProblemDetails ? 'application/problem+json' : 'application/json',
      });
      res.end(JSON.stringify(data));
    };

    const sendProblemDetails = (err: ProblemDetailsError) => {
      sendJson(err.status, err.toResponse(), true);
    };

    const parseJsonBody = async (): Promise<Record<string, unknown>> => {
      return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', (chunk) => {
          body += chunk.toString();
        });
        req.on('end', () => {
          try {
            resolve(body ? JSON.parse(body) : {});
          } catch (err) {
            reject(err);
          }
        });
        req.on('error', reject);
      });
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
          reqWithUser.user!,
          targetUserId,
          body as unknown as { role: any; reason: string }
        );
        return sendJson(200, updated);
      }

      // 3. Incidents Endpoints (/api/v1/incidents)
      if (pathname === '/api/v1/incidents' && method === 'GET') {
        const incidents = await incidentsService.getIncidents();
        return sendJson(200, incidents);
      }
      if (pathname.startsWith('/api/v1/incidents/') && method === 'GET') {
        const id = pathname.replace('/api/v1/incidents/', '');
        const incident = await incidentsService.getIncidentById(id);
        return sendJson(200, incident);
      }

      // 4. Jobs Endpoints (/api/v1/jobs)
      if (pathname === '/api/v1/jobs' && method === 'GET') {
        const jobs = await jobsService.getJobs();
        return sendJson(200, jobs);
      }
      if (pathname.startsWith('/api/v1/jobs/') && method === 'GET') {
        const id = pathname.replace('/api/v1/jobs/', '');
        const job = await jobsService.getJobById(id);
        return sendJson(200, job);
      }

      // 5. Services Catalog (/api/v1/services)
      if (pathname === '/api/v1/services' && method === 'GET') {
        const services = await servicesCatalogService.getServices();
        return sendJson(200, services);
      }

      // 6. Audit Logs (/api/v1/audit-logs)
      if (pathname === '/api/v1/audit-logs' && method === 'GET') {
        const logs = await auditService.getAuditLogs();
        return sendJson(200, logs);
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
