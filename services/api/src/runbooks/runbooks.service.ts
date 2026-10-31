import {
  createNotFoundError,
  createForbiddenError,
} from '../common/filters/problem-details-exception.filter.ts';
import { CacheService } from '../cache/cache.service.ts';
import type {
  Runbook,
  RunbookVersion,
  CreateRunbookDto,
  UpdateRunbookDto,
  RunbookSearchQueryDto,
  RunbookSearchResult,
  SimilarIncidentRecord,
  SimilarIncidentsQueryDto,
} from '@sentinelops/contracts';

export class RunbooksService {
  private runbooks: Map<string, Runbook> = new Map();
  private versions: Map<string, RunbookVersion[]> = new Map();
  private historicalIncidents: SimilarIncidentRecord[] = [];
  private readonly cacheService?: CacheService;

  constructor(cacheService?: CacheService) {
    this.cacheService = cacheService;
    this.seedCanonicalRunbooks();
    this.seedHistoricalIncidents();
  }

  public getCacheService(): CacheService | undefined {
    return this.cacheService;
  }

  private seedCanonicalRunbooks(): void {
    const canonicals: Array<{
      id: string;
      title: string;
      slug: string;
      category: Runbook['category'];
      errorSignature: string;
      serviceName: string;
      content: string;
      sections: RunbookVersion['sections'];
    }> = [
      {
        id: 'rb-checkout-pool',
        title: 'Database Connection Pool Saturation & Recovery',
        slug: 'checkout-db-pool-exhaustion',
        category: 'database',
        errorSignature: 'e3a89012f4b1',
        serviceName: 'checkout-api',
        content: 'Standard Operating Procedure for handling database connection pool exhaustion in checkout services.',
        sections: {
          symptoms: ['Elevated HTTP 500 on /checkout routes', 'ConnectionPoolExhausted error messages', 'DB pool gauge > 90%'],
          diagnostics: ['Run PromQL sum(pg_stat_activity_count)', 'Inspect slow query log for locks', 'Verify active sockets'],
          mitigation: ['Execute simulated checkout service restart', 'Reset idle pool handles', 'Shed non-critical traffic'],
          rollback: ['Revert pool sizing configuration', 'Re-enable traffic queues'],
          escalation: ['Escalate to Lead DBA if saturation continues > 5 minutes'],
        },
      },
      {
        id: 'rb-inventory-timeout',
        title: 'Inventory Dependency Timeout & Circuit Breaker SOP',
        slug: 'inventory-dependency-timeout',
        category: 'performance',
        errorSignature: 'b7f921a4c8e2',
        serviceName: 'inventory-api',
        content: 'Standard Operating Procedure for downstream inventory latency spikes and circuit breaker tripping.',
        sections: {
          symptoms: ['Response latency > 2000ms on stock checks', 'Downstream HTTP 504 Gateway Timeout', 'Circuit breaker OPEN'],
          diagnostics: ['Check dependency_request_duration_seconds for inventory', 'Inspect inventory container health', 'Examine network latency'],
          mitigation: ['Enable inventory circuit breaker fallback mode', 'Serve cached catalog stock counts', 'Restart inventory container'],
          rollback: ['Disable fallback mode once inventory returns HTTP 200 latency < 150ms'],
          escalation: ['Escalate to Core Inventory team if downstream is down > 10 minutes'],
        },
      },
      {
        id: 'rb-payment-timeout',
        title: 'External Payment Gateway Intermittent Failures',
        slug: 'payment-gateway-timeout',
        category: 'networking',
        errorSignature: 'd8a176e02f9c',
        serviceName: 'checkout-api',
        content: 'Standard Operating Procedure for intermittent third-party payment processor dropouts.',
        sections: {
          symptoms: ['Checkout failures with E_GATEWAY_TIMEOUT', 'Drop-off on card confirmation', 'Retry queue spike'],
          diagnostics: ['Query external dependency health', 'Check payment partner status page', 'Inspect webhook latency'],
          mitigation: ['Route to secondary payment gateway', 'Increase idempotency retry window', 'Notify customer support'],
          rollback: ['Switch primary gateway back after 100 consecutive probe transactions succeed'],
          escalation: ['Contact third-party partner emergency line and notify Finance Ops'],
        },
      },
      {
        id: 'rb-memory-leak',
        title: 'Memory Leak & Elevated Latency Without Errors',
        slug: 'memory-leak-restart',
        category: 'performance',
        errorSignature: 'a94b3c21e05d',
        serviceName: 'checkout-api',
        content: 'Guidance for diagnosing subtle performance degradation and memory leaks without error spikes.',
        sections: {
          symptoms: ['Monotonic rise in container RSS memory', 'P99 latency creeping from 50ms to 800ms', 'Zero HTTP 5xx errors recorded'],
          diagnostics: ['Inspect container memory usage against cgroup limit', 'Correlate latency degradation with uptime', 'Review garbage collection frequency'],
          mitigation: ['Execute graceful rolling service restart', 'Temporarily increase memory buffer', 'Clear LRU cache stores'],
          rollback: ['Revert runtime flags if memory leak was introduced by recent config change'],
          escalation: ['Assign high-priority bug ticket to service team for heap analysis'],
        },
      },
      {
        id: 'rb-bad-deployment',
        title: 'High 5xx Error Rate After Deployment Rollback SOP',
        slug: 'bad-deployment-rollback',
        category: 'deployment',
        errorSignature: '9f8a41b2c6d3',
        serviceName: 'checkout-api',
        content: 'Standard Operating Procedure for executing an immediate rollback after a faulty deployment.',
        sections: {
          symptoms: ['Immediate spike in HTTP 500 error rate following new deployment SHA', 'Unhandled exception traces', 'Failed health probes'],
          diagnostics: ['Verify commit SHA of active deployment against previous release', 'Check application initialization logs', 'Inspect schema compatibility'],
          mitigation: ['Execute rollback_demo_deployment to previous verified stable SHA', 'Purge edge caches', 'Verify service recovers to HTTP 200'],
          rollback: ['If rollback fails due to non-backwards-compatible schema change, engage on-call DBA immediately'],
          escalation: ['Declare Sev-1 and notify Release Manager and Engineering Lead'],
        },
      },
      {
        id: 'rb-queue-backlog',
        title: 'Queue Backlog & Worker Consumer Scaling',
        slug: 'queue-backlog-worker-scale',
        category: 'queue',
        errorSignature: 'f108c34e91d0',
        serviceName: 'notification-worker',
        content: 'Standard Operating Procedure for clearing asynchronous queue congestion and scaling worker consumers.',
        sections: {
          symptoms: ['demo_queue_depth metric rising continuously', 'Message processing delay exceeding 120s', 'SLA breach notifications'],
          diagnostics: ['Query queue depth gauge and thread pool utilization', 'Check for poisoned / dead-letter messages', 'Inspect lock contention'],
          mitigation: ['Scale worker consumer replicas from 2 to 6', 'Purge invalid test queue messages with clear_demo_test_queue', 'Increase concurrency limit'],
          rollback: ['Scale worker replicas back to baseline once queue backlog is drained'],
          escalation: ['Alert Asynchronous Messaging team if queue cluster throughput remains saturated'],
        },
      },
    ];

    for (const c of canonicals) {
      const runbook: Runbook = {
        id: c.id,
        title: c.title,
        slug: c.slug,
        category: c.category,
        serviceName: c.serviceName,
        status: 'published',
        currentVersion: 1,
        errorSignature: c.errorSignature,
        currentContent: c.content,
        sections: c.sections,
        createdAt: '2026-10-20T00:00:00.000Z',
        updatedAt: '2026-10-20T00:00:00.000Z',
        archivedAt: null,
      };

      const version: RunbookVersion = {
        id: `${c.id}-v1`,
        runbookId: c.id,
        version: 1,
        title: c.title,
        content: c.content,
        sections: c.sections,
        errorSignature: c.errorSignature,
        createdBy: 'admin@sentinelops.test',
        createdAt: '2026-10-20T00:00:00.000Z',
      };

      this.runbooks.set(runbook.id, runbook);
      this.versions.set(runbook.id, [version]);
    }
  }

  private seedHistoricalIncidents(): void {
    this.historicalIncidents = [
      {
        id: 'inc-hist-0080',
        incidentNumber: 'INC-0080',
        title: 'Checkout Database Connection Pool Saturation',
        serviceName: 'checkout-api',
        severity: 'sev-2',
        status: 'resolved',
        errorSignature: 'e3a89012f4b1',
        priorResolution: 'Reset checkout connection pool handles and restarted checkout-api worker threads.',
        resolutionWorked: true,
        resolvedAt: '2026-09-15T14:30:00.000Z',
        similarityScore: 0.95,
        disclaimer: 'Textual similarity does NOT prove identical root cause.',
      },
      {
        id: 'inc-hist-0081',
        incidentNumber: 'INC-0081',
        title: 'Inventory Dependency Timeout Latency Surge',
        serviceName: 'inventory-api',
        severity: 'sev-2',
        status: 'resolved',
        errorSignature: 'b7f921a4c8e2',
        priorResolution: 'Enabled circuit breaker fallback mode to serve cached catalog stock while restarting inventory service.',
        resolutionWorked: true,
        resolvedAt: '2026-09-25T11:22:00.000Z',
        similarityScore: 0.92,
        disclaimer: 'Textual similarity does NOT prove identical root cause.',
      },
      {
        id: 'inc-hist-0082',
        incidentNumber: 'INC-0082',
        title: 'Notification Worker Queue Backlog Alert',
        serviceName: 'notification-worker',
        severity: 'sev-3',
        status: 'resolved',
        errorSignature: 'f108c34e91d0',
        priorResolution: 'Scaled consumer worker threads from 2 to 6 and cleared invalid test messages.',
        resolutionWorked: true,
        resolvedAt: '2026-10-10T09:45:00.000Z',
        similarityScore: 0.88,
        disclaimer: 'Textual similarity does NOT prove identical root cause.',
      },
      {
        id: 'inc-hist-0083',
        incidentNumber: 'INC-0083',
        title: 'Checkout In-Memory Cache Deadlock Under Load',
        serviceName: 'checkout-api',
        severity: 'sev-2',
        status: 'resolved',
        errorSignature: 'c49a1e053f88',
        priorResolution: 'In-place service reload failed because lock handles remained open; required full container redeployment with clean socket initialization.',
        resolutionWorked: false,
        resolvedAt: '2026-10-15T16:00:00.000Z',
        similarityScore: 0.84,
        disclaimer: 'Textual similarity does NOT prove identical root cause.',
      },
    ];
  }

  public listRunbooks(query?: RunbookSearchQueryDto): Runbook[] {
    const results: Runbook[] = [];
    const includeArchived = query?.includeArchived === true;

    for (const rb of this.runbooks.values()) {
      if (!includeArchived && rb.archivedAt) {
        continue;
      }
      if (query?.category && rb.category !== query.category) {
        continue;
      }
      if (query?.serviceId && rb.serviceId !== query.serviceId) {
        continue;
      }
      results.push(rb);
    }

    return results;
  }

  public searchRunbooks(query: RunbookSearchQueryDto): { matches: RunbookSearchResult[]; totalMatches: number; notice?: string } {
    const q = (query.q || '').toLowerCase().trim();
    if (!q) {
      return { matches: [], totalMatches: 0, notice: 'no relevant runbook found' };
    }

    const matches: RunbookSearchResult[] = [];

    for (const rb of this.runbooks.values()) {
      if (!query.includeArchived && rb.archivedAt) continue;

      let score = 0;
      let relevantSection: RunbookSearchResult['relevantSection'] = 'general';
      let headline = rb.title;

      if (rb.title.toLowerCase().includes(q)) {
        score += 10;
        headline = rb.title;
      }
      if (rb.errorSignature && rb.errorSignature.toLowerCase().includes(q)) {
        score += 15;
        headline = `Error signature: ${rb.errorSignature}`;
      }
      if (rb.sections) {
        for (const s of rb.sections.symptoms) {
          if (s.toLowerCase().includes(q)) {
            score += 5;
            relevantSection = 'symptoms';
            headline = s;
            break;
          }
        }
        for (const m of rb.sections.mitigation) {
          if (m.toLowerCase().includes(q)) {
            score += 8;
            relevantSection = 'mitigation';
            headline = m;
            break;
          }
        }
      }

      if (score > 0) {
        matches.push({
          runbookId: rb.id,
          version: rb.currentVersion,
          title: rb.title,
          slug: rb.slug,
          category: rb.category,
          errorSignature: rb.errorSignature,
          headline,
          rank: score,
          relevantSection,
        });
      }
    }

    matches.sort((a, b) => b.rank - a.rank);

    if (matches.length === 0) {
      return { matches: [], totalMatches: 0, notice: 'no relevant runbook found' };
    }

    return {
      matches: matches.slice(0, query.limit || 10),
      totalMatches: matches.length,
    };
  }

  public getRunbook(id: string): Runbook & { versions: RunbookVersion[] } {
    const rb = this.runbooks.get(id);
    if (!rb) {
      throw createNotFoundError('Runbook', id);
    }
    const versions = this.versions.get(id) || [];
    return { ...rb, versions };
  }

  public getRunbookVersion(id: string, versionNumber: number): RunbookVersion {
    const versions = this.versions.get(id);
    if (!versions) {
      throw createNotFoundError('Runbook versions for', id);
    }
    const v = versions.find((ver) => ver.version === versionNumber);
    if (!v) {
      throw createNotFoundError(`Runbook '${id}' version`, String(versionNumber));
    }
    return v;
  }

  public createRunbook(dto: CreateRunbookDto, user: { id: string; role: string }): Runbook {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role cannot create runbooks.');
    }

    const id = 'rb-' + Math.random().toString(36).slice(2, 11);
    const slug = dto.slug || dto.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const runbook: Runbook = {
      id,
      title: dto.title,
      slug,
      category: dto.category || 'incident_response',
      serviceId: dto.serviceId,
      serviceName: dto.serviceName,
      status: 'published',
      currentVersion: 1,
      errorSignature: dto.errorSignature,
      currentContent: dto.content,
      sections: dto.sections,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      archivedAt: null,
    };

    const version: RunbookVersion = {
      id: `${id}-v1`,
      runbookId: id,
      version: 1,
      title: dto.title,
      content: dto.content,
      sections: dto.sections,
      errorSignature: dto.errorSignature,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };

    this.runbooks.set(id, runbook);
    this.versions.set(id, [version]);
    if (this.cacheService) { this.cacheService.invalidateDomain('runbooks').catch(() => {}); }

    return runbook;
  }

  public updateRunbook(id: string, dto: UpdateRunbookDto, user: { id: string; role: string }): Runbook {
    if (user.role === 'viewer') {
      throw createForbiddenError('Public viewer role cannot update runbooks.');
    }

    const rb = this.runbooks.get(id);
    if (!rb) {
      throw createNotFoundError('Runbook', id);
    }

    const nextVersionNumber = rb.currentVersion + 1;
    const title = dto.title || rb.title;

    const newVersion: RunbookVersion = {
      id: `${id}-v${nextVersionNumber}`,
      runbookId: id,
      version: nextVersionNumber,
      title,
      content: dto.content,
      sections: dto.sections,
      errorSignature: dto.errorSignature || rb.errorSignature,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };

    const existingVersions = this.versions.get(id) || [];
    existingVersions.push(newVersion);
    this.versions.set(id, existingVersions);

    rb.title = title;
    rb.currentVersion = nextVersionNumber;
    rb.currentContent = dto.content;
    rb.sections = dto.sections;
    if (dto.category) rb.category = dto.category;
    if (dto.errorSignature) rb.errorSignature = dto.errorSignature;
    rb.updatedAt = new Date().toISOString();
    if (this.cacheService) { this.cacheService.invalidateDomain('runbooks').catch(() => {}); }

    return rb;
  }

  public archiveRunbook(id: string, user: { id: string; role: string }): Runbook {
    if (user.role !== 'admin') {
      throw createForbiddenError('Only admin role can archive runbooks.');
    }

    const rb = this.runbooks.get(id);
    if (!rb) {
      throw createNotFoundError('Runbook', id);
    }

    rb.status = 'archived';
    rb.archivedAt = new Date().toISOString();
    rb.updatedAt = new Date().toISOString();
    if (this.cacheService) { this.cacheService.invalidateDomain('runbooks').catch(() => {}); }

    return rb;
  }

  public findSimilarIncidents(query: SimilarIncidentsQueryDto): {
    incidents: SimilarIncidentRecord[];
    total: number;
    disclaimer: string;
  } {
    const results: SimilarIncidentRecord[] = [];
    const sig = (query.errorSignature || '').toLowerCase();
    const svc = (query.serviceName || '').toLowerCase();

    for (const inc of this.historicalIncidents) {
      if (sig && inc.errorSignature.toLowerCase() === sig) {
        results.push(inc);
      } else if (svc && inc.serviceName.toLowerCase() === svc) {
        results.push(inc);
      } else if (!sig && !svc) {
        results.push(inc);
      }
    }

    return {
      incidents: results.slice(0, query.limit || 5),
      total: results.length,
      disclaimer: 'Textual similarity does NOT prove identical root cause.',
    };
  }
}
