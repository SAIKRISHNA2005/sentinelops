/**
 * SentinelOps Services & Incident Lifecycle Verification Suite
 * Traceability: Spec §6, §8, §9, Feature 4, Appendix B.1, Appendix Q.3 Invariants
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Services Catalog REST API & Soft Deletion', () => {
  it('ServicesCatalogService can list active services, filter by tier, and exclude archived', async () => {
    const { ServicesCatalogService } = await import('../services/api/src/services-catalog/services.service.ts');
    const service = new ServicesCatalogService();

    const all = await service.getServices();
    assert.ok(all.length >= 3, 'Must return at least 3 seeded services');
    assert.ok(all.every((s) => !s.archivedAt), 'Default listing must exclude archived services');

    const tier1 = await service.getServices(false, 'tier-1');
    assert.ok(tier1.every((s) => s.tier === 'tier-1'), 'Must filter by tier-1');
  });

  it('ServicesCatalogService validates service slug, tier, and duplicate names', async () => {
    const { ServicesCatalogService } = await import('../services/api/src/services-catalog/services.service.ts');
    const service = new ServicesCatalogService();

    // Invalid slug with uppercase / spaces
    await assert.rejects(
      async () => {
        await service.createService({
          name: 'Invalid Service Name',
          tier: 'tier-1',
          environment: 'production',
        });
      },
      (err) => {
        assert.strictEqual(err.status, 400);
        return true;
      }
    );

    // Duplicate name
    await assert.rejects(
      async () => {
        await service.createService({
          name: 'checkout-service',
          tier: 'tier-1',
          environment: 'production',
        });
      },
      (err) => {
        assert.strictEqual(err.status, 400);
        return true;
      }
    );
  });

  it('ServicesCatalogService creates service, enforces optimistic locking on update, and soft-deletes', async () => {
    const { ServicesCatalogService } = await import('../services/api/src/services-catalog/services.service.ts');
    const service = new ServicesCatalogService();

    const created = await service.createService({
      name: 'notification-service',
      tier: 'tier-2',
      environment: 'production',
      repositoryUrl: 'https://github.com/sentinelops/notification-service',
      description: 'Customer notification dispatch adapter',
      dependencies: ['checkout-service'],
    });

    assert.ok(created.id, 'Must assign UUID v4');
    assert.strictEqual(created.version, 1, 'Initial version must be 1');

    // Update with correct version
    const updated = await service.updateService(created.id, {
      tier: 'tier-1',
      version: 1,
    });
    assert.strictEqual(updated.version, 2, 'Version must increment to 2');
    assert.strictEqual(updated.tier, 'tier-1');

    // Update with stale version -> HTTP 409 Conflict
    await assert.rejects(
      async () => {
        await service.updateService(created.id, {
          tier: 'tier-3',
          version: 1, // stale
        });
      },
      (err) => {
        assert.strictEqual(err.status, 409, 'Must return 409 Conflict on stale version');
        return true;
      }
    );

    // Soft delete
    const archived = await service.archiveService(created.id);
    assert.ok(archived.archivedAt, 'Must set archivedAt timestamp');

    // Excluded from default listing
    const activeList = await service.getServices(false);
    assert.ok(!activeList.some((s) => s.id === created.id), 'Archived service must be excluded from default list');

    // Included when includeArchived = true
    const fullList = await service.getServices(true);
    assert.ok(fullList.some((s) => s.id === created.id), 'Archived service must be included when requested');
  });
});

describe('Suite 2: Incident Lifecycle State Machine (Spec Appendix B.1)', () => {
  it('enforces legal forward transitions: open -> acknowledged -> investigating -> mitigating -> resolved', async () => {
    const { IncidentsService } = await import('../services/api/src/incidents/incidents.service.ts');
    const service = new IncidentsService();

    const incident = await service.createIncident({
      title: 'Checkout API Latency Spike',
      severity: 'critical',
      environment: 'production',
      serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      summary: 'P99 latency elevated above 1500ms',
    });

    assert.strictEqual(incident.status, 'open', 'Initial status must be open');
    assert.strictEqual(incident.version, 1);

    // 1. open -> acknowledged
    const acked = await service.transitionIncident(incident.id, {
      toStatus: 'acknowledged',
      version: 1,
    });
    assert.strictEqual(acked.status, 'acknowledged');
    assert.strictEqual(acked.version, 2);

    // 2. acknowledged -> investigating
    const investigating = await service.transitionIncident(incident.id, {
      toStatus: 'investigating',
      version: 2,
    });
    assert.strictEqual(investigating.status, 'investigating');
    assert.strictEqual(investigating.version, 3);

    // 3. investigating -> identified
    const identified = await service.transitionIncident(incident.id, {
      toStatus: 'identified',
      version: 3,
    });
    assert.strictEqual(identified.status, 'identified');
    assert.strictEqual(identified.version, 4);

    // 4. identified -> mitigating
    const mitigating = await service.transitionIncident(incident.id, {
      toStatus: 'mitigating',
      version: 4,
    });
    assert.strictEqual(mitigating.status, 'mitigating');
    assert.strictEqual(mitigating.version, 5);

    // 5. mitigating -> resolved (requires resolutionSummary)
    const resolved = await service.transitionIncident(incident.id, {
      toStatus: 'resolved',
      resolutionSummary: 'Applied maxmemory-policy fix and restarted checkout-service pod replica',
      version: 5,
    });
    assert.strictEqual(resolved.status, 'resolved');
    assert.strictEqual(resolved.version, 6);
    assert.ok(resolved.resolvedAt, 'Must set resolvedAt timestamp');
  });

  it('rejects illegal transition jumps with HTTP 400 Bad Request', async () => {
    const { IncidentsService } = await import('../services/api/src/incidents/incidents.service.ts');
    const service = new IncidentsService();

    const incident = await service.createIncident({
      title: 'Database Pool Starvation',
      severity: 'high',
      environment: 'production',
      serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      summary: 'Pool exhaustion',
    });

    // Illegal jump: open -> mitigating
    await assert.rejects(
      async () => {
        await service.transitionIncident(incident.id, {
          toStatus: 'mitigating',
          version: 1,
        });
      },
      (err) => {
        assert.strictEqual(err.status, 400, 'Must return 400 Bad Request on illegal transition');
        assert.ok(err.detail.includes('Illegal state transition'));
        return true;
      }
    );
  });

  it('requires resolutionSummary to resolve and reason to reopen', async () => {
    const { IncidentsService } = await import('../services/api/src/incidents/incidents.service.ts');
    const service = new IncidentsService();

    const incident = await service.createIncident({
      title: 'Payment Gateway Timeout',
      severity: 'critical',
      environment: 'production',
      serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      summary: 'Gateway timeout',
    });

    const investigating = await service.transitionIncident(incident.id, {
      toStatus: 'investigating',
      version: 1,
    });

    // Attempt resolve without resolutionSummary -> 400 Bad Request
    await assert.rejects(
      async () => {
        await service.transitionIncident(incident.id, {
          toStatus: 'resolved',
          version: 2,
        });
      },
      (err) => {
        assert.strictEqual(err.status, 400);
        return true;
      }
    );

    // Resolve with resolutionSummary
    const resolved = await service.transitionIncident(incident.id, {
      toStatus: 'resolved',
      resolutionSummary: 'Failover to secondary payment gateway completed',
      version: 2,
    });
    assert.strictEqual(resolved.status, 'resolved');

    // Attempt reopen without reason -> 400 Bad Request
    await assert.rejects(
      async () => {
        await service.transitionIncident(incident.id, {
          toStatus: 'open',
          version: 3,
        });
      },
      (err) => {
        assert.strictEqual(err.status, 400);
        return true;
      }
    );

    // Reopen with reason
    const reopened = await service.transitionIncident(
      incident.id,
      {
        toStatus: 'open',
        reason: 'Payment timeout re-occurred for EU region transactions',
        version: 3,
      },
      { name: 'SRE Lead' }
    );
    assert.strictEqual(reopened.status, 'open');
    assert.strictEqual(reopened.resolvedAt, undefined, 'resolvedAt must be cleared on reopen');

    // Check reopen history recorded
    const reopens = await service.getReopenHistory(incident.id);
    assert.strictEqual(reopens.length, 1);
    assert.strictEqual(reopens[0].reason, 'Payment timeout re-occurred for EU region transactions');
    assert.strictEqual(reopens[0].reopenedBy, 'SRE Lead');
  });

  it('rejects arbitrary status change via updateIncident (PATCH)', async () => {
    const { IncidentsService } = await import('../services/api/src/incidents/incidents.service.ts');
    const service = new IncidentsService();

    const incident = await service.createIncident({
      title: 'Inventory Sync Lag',
      severity: 'low',
      environment: 'staging',
      serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      summary: 'Sync delay',
    });

    await assert.rejects(
      async () => {
        await service.updateIncident(incident.id, {
          status: 'resolved', // arbitrary PATCH jump
          version: 1,
        });
      },
      (err) => {
        assert.strictEqual(err.status, 400);
        assert.ok(err.detail.includes('Arbitrary status modifications via PATCH are disallowed'));
        return true;
      }
    );
  });
});

describe('Suite 3: Incident Timeline Events & Assignment', () => {
  it('records timeline events on transition, assignment, and comments', async () => {
    const { IncidentsService } = await import('../services/api/src/incidents/incidents.service.ts');
    const service = new IncidentsService();

    const incident = await service.createIncident({
      title: 'Checkout Memory Saturation',
      severity: 'critical',
      environment: 'production',
      serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
      summary: 'Memory exhaustion',
    });

    // 1. Transition to investigating
    await service.transitionIncident(
      incident.id,
      { toStatus: 'investigating', version: 1 },
      { name: 'On-Call SRE' }
    );

    // 2. Assign incident
    await service.assignIncident(
      incident.id,
      { assigneeId: '00000000-0000-0000-0000-000000000002', assigneeName: 'Incident Responder', version: 2 },
      { name: 'Lead SRE' }
    );

    // 3. Add comment
    await service.addComment(
      incident.id,
      { comment: 'Investigating heap dump from container checkout-7f9b8c-x1.' },
      { name: 'Incident Responder' }
    );

    const timeline = await service.getTimelineEvents(incident.id);
    assert.ok(timeline.length >= 4, 'Must have creation + transition + assignment + comment events');

    const types = timeline.map((e) => e.type);
    assert.ok(types.includes('status_change'));
    assert.ok(types.includes('assignment'));
    assert.ok(types.includes('comment'));
  });
});

describe('Suite 4: Idempotency Interceptor & Request Caching', () => {
  beforeEach(async () => {
    const { IdempotencyInterceptor } = await import(
      '../services/api/src/common/interceptors/idempotency.interceptor.ts'
    );
    IdempotencyInterceptor.clearStore();
  });

  it('same idempotency key and same payload returns cached response without re-executing handler', async () => {
    const { IdempotencyInterceptor } = await import(
      '../services/api/src/common/interceptors/idempotency.interceptor.ts'
    );
    const interceptor = new IdempotencyInterceptor();

    let executionCount = 0;
    const handler = async () => {
      executionCount++;
      return { status: 201, data: { incidentId: 'inc-001', generatedNumber: 'INC-1001' } };
    };

    const payload = { title: 'Test Alert', severity: 'high' };

    // First execution
    const firstResult = await interceptor.execute(
      'key-12345',
      '/api/v1/incidents',
      'user-1',
      payload,
      handler
    );
    assert.strictEqual(firstResult.status, 201);
    assert.strictEqual(firstResult.isCached, false);
    assert.strictEqual(executionCount, 1);

    // Second execution with same key and same payload
    const secondResult = await interceptor.execute(
      'key-12345',
      '/api/v1/incidents',
      'user-1',
      payload,
      handler
    );
    assert.strictEqual(secondResult.status, 201);
    assert.strictEqual(secondResult.isCached, true, 'Second execution must return cached response');
    assert.strictEqual(executionCount, 1, 'Handler must not be executed a second time');
  });

  it('same idempotency key with different payload throws HTTP 409 Conflict', async () => {
    const { IdempotencyInterceptor } = await import(
      '../services/api/src/common/interceptors/idempotency.interceptor.ts'
    );
    const interceptor = new IdempotencyInterceptor();

    const handler = async () => ({ status: 201, data: { success: true } });

    // First call
    await interceptor.execute('key-collide-1', '/api/v1/incidents', 'user-1', { a: 1 }, handler);

    // Second call with different payload -> 409 Conflict
    await assert.rejects(
      async () => {
        await interceptor.execute('key-collide-1', '/api/v1/incidents', 'user-1', { a: 2 }, handler);
      },
      (err) => {
        assert.strictEqual(err.status, 409);
        assert.ok(err.detail.includes('Idempotency key collision'));
        return true;
      }
    );
  });
});

describe('Suite 5: Zero Secrets Scan Across Milestone Files', () => {
  const filesToScan = [
    'services/api/src/services-catalog/services.service.ts',
    'services/api/src/services-catalog/services.controller.ts',
    'services/api/src/incidents/incidents.service.ts',
    'services/api/src/incidents/incidents.controller.ts',
    'services/api/src/incidents/incidents.repository.ts',
    'services/api/src/common/interceptors/idempotency.interceptor.ts',
    'database/migrations/005_incident_lifecycle_and_service_registry.sql',
    'packages/contracts/src/incidents.ts',
  ];

  it('zero secrets present in newly introduced or updated milestone files', () => {
    const forbiddenPatterns = [
      /SUPABASE_SERVICE_ROLE_KEY/i,
      /postgres:\/\/.*:.*@/i,
      /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      /password\s*=\s*['"][^'"]{8,}['"]/i,
    ];

    for (const relPath of filesToScan) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `Target file must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf-8');

      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Forbidden secret pattern ${pattern} found in ${relPath}`);
      }
    }
  });
});

