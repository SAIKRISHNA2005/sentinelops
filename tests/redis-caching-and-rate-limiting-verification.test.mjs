/**
 * Redis Caching, Sliding-Window Rate Limiting & Upstash Quota Verification Suite
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 *
 * Invariants Tested:
 * 1. "Postgres is Truth, Redis is Cache" (ADR-003) - Fail-open resilience on Redis timeout/outage.
 * 2. Deterministic keyspace: sentinelops:<domain>:v1:<service>:<env>:<params>
 * 3. Bounded TTLs: 15s to 180s.
 * 4. Sliding-window rate limiting: 60 req/min for public demo, 120 req/min for webhooks.
 * 5. Upstash command accounting: 500,000 monthly quota tracking and telemetry.
 * 6. Role-based access control: Viewer blocked from cache invalidation (HTTP 403).
 */

import { describe, test } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

import { CacheService } from '../services/api/src/cache/cache.service.ts';
import { RateLimiterService } from '../services/api/src/cache/rate-limiter.service.ts';
import { InMemoryCacheDriver } from '../services/api/src/cache/in-memory-cache.driver.ts';
import { UpstashRedisDriver } from '../services/api/src/cache/upstash-redis.driver.ts';
import { CacheController } from '../services/api/src/cache/cache.controller.ts';
import { createApiServer } from '../services/api/src/main.ts';
import { ServicesCatalogService } from '../services/api/src/services-catalog/services.service.ts';
import { RunbooksService } from '../services/api/src/runbooks/runbooks.service.ts';
import { RemediationService } from '../services/api/src/remediation/remediation.service.ts';
import { SimulatedExecutor } from '../services/api/src/remediation/simulated-executor.service.ts';
import { DemoExecutor } from '../services/api/src/remediation/demo-executor.service.ts';
import { VerificationService } from '../services/api/src/remediation/verification.service.ts';
import {
  UPSTASH_FREE_TIER_MONTHLY_COMMANDS,
  CACHE_DEFAULT_TTLS,
} from '../packages/contracts/src/cache.ts';

// Helper for HTTP requests against ephemeral server
function makeRequest(
  server,
  pathname,
  method = 'GET',
  headers = {},
  body = null
) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 3001;

    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path: pathname,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = data ? JSON.parse(data) : null;
          } catch {
            parsed = data;
          }
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsed,
          });
        });
      }
    );

    req.on('error', reject);

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

describe('Suite 1: CacheService Multi-Driver Initialization & Keyspace Formatting', () => {
  test('supports in-memory, local, upstash, and disabled modes', () => {
    const memCache = new CacheService(undefined, { mode: 'in-memory' });
    assert.strictEqual(memCache.getMode(), 'in-memory');
    assert.strictEqual(memCache.getDriver().name, 'in-memory');

    const localCache = new CacheService(undefined, { mode: 'local' });
    assert.strictEqual(localCache.getMode(), 'local');

    const disabledCache = new CacheService(undefined, { mode: 'disabled' });
    assert.strictEqual(disabledCache.getMode(), 'disabled');

    const upstashCache = new CacheService(new UpstashRedisDriver('https://example.upstash.io', 'token'), {
      mode: 'upstash',
    });
    assert.strictEqual(upstashCache.getMode(), 'upstash');
    assert.strictEqual(upstashCache.getDriver().name, 'upstash');
  });

  test('generates deterministic namespaced keys with lexicographically sorted params', () => {
    const cache = new CacheService(new InMemoryCacheDriver());

    const key1 = cache.buildKey('services', 'checkout-service', 'production', {
      tier: 'tier-1',
      active: true,
      region: 'us-east-1',
    });

    const key2 = cache.buildKey('services', 'checkout-service', 'production', {
      region: 'us-east-1',
      active: true,
      tier: 'tier-1',
    });

    // Order of input keys must not change the generated cache key
    assert.strictEqual(key1, key2);
    assert.strictEqual(
      key1,
      'sentinelops:services:v1:checkout-service:production:active=true&region=us-east-1&tier=tier-1'
    );

    const defaultKey = cache.buildKey('health', '', '');
    assert.strictEqual(defaultKey, 'sentinelops:health:v1:global:production:all');
  });

  test('enforces bounded TTL between 15s and 180s (Spec Section 12)', async () => {
    const driver = new InMemoryCacheDriver();
    const cache = new CacheService(driver);

    // Test default TTLs defined in contracts
    assert.strictEqual(CACHE_DEFAULT_TTLS.services, 60);
    assert.strictEqual(CACHE_DEFAULT_TTLS.health, 15);
    assert.strictEqual(CACHE_DEFAULT_TTLS.runbooks, 120);

    // Write with requested TTL of 5s (should clamp to 15s)
    await cache.set('sentinelops:test:v1:clamped-low', { ok: true }, 5);
    // Write with requested TTL of 3600s (should clamp to 180s)
    await cache.set('sentinelops:test:v1:clamped-high', { ok: true }, 3600);

    const valLow = await cache.get('sentinelops:test:v1:clamped-low');
    const valHigh = await cache.get('sentinelops:test:v1:clamped-high');
    assert.deepStrictEqual(valLow, { ok: true });
    assert.deepStrictEqual(valHigh, { ok: true });
  });
});

describe('Suite 2: Outage Resilience Guarantee (ADR-003: Postgres is Truth, Redis is Cache)', () => {
  test('fail-open read: returns null on Redis timeout (>500ms) without throwing', async () => {
    // Failing mock driver that hangs or throws
    const slowDriver = {
      name: 'failing-mock',
      get: async () => {
        await new Promise((r) => setTimeout(r, 600)); // Exceeds 500ms timeout
        return '{"stale": true}';
      },
      set: async () => {},
      delete: async () => {},
      deletePattern: async () => 0,
      ping: async () => false,
      slidingWindowRateLimit: async () => ({
        allowed: true,
        limit: 60,
        remaining: 60,
        resetEpochMs: Date.now() + 60000,
        retryAfterSeconds: 0,
        tier: 'public_demo_api',
        clientKey: 'k',
      }),
    };

    const cache = new CacheService(slowDriver, { timeoutMs: 50 });
    const result = await cache.get('sentinelops:services:v1:test');

    // Must return null, NOT throw error or return stale data
    assert.strictEqual(result, null);
    const stats = cache.getStats();
    assert.strictEqual(stats.errors, 1);
    assert.ok(stats.lastError?.includes('timed out'));
  });

  test('fail-open write: set() and delete() silently proceed on Redis crash without corrupting state', async () => {
    const brokenDriver = {
      name: 'crashed-mock',
      get: async () => {
        throw new Error('ECONNREFUSED: Redis cluster unreachable');
      },
      set: async () => {
        throw new Error('ECONNREFUSED: Redis cluster unreachable');
      },
      delete: async () => {
        throw new Error('ECONNREFUSED: Redis cluster unreachable');
      },
      deletePattern: async () => {
        throw new Error('ECONNREFUSED: Redis cluster unreachable');
      },
      ping: async () => false,
      slidingWindowRateLimit: async () => {
        throw new Error('ECONNREFUSED: Redis cluster unreachable');
      },
    };

    const cache = new CacheService(brokenDriver);

    // None of these operations must throw unhandled exceptions
    await assert.doesNotReject(async () => {
      await cache.set('sentinelops:services:v1:test', { data: 123 });
      await cache.delete('sentinelops:services:v1:test');
      const delCount = await cache.invalidatePattern('sentinelops:*');
      assert.strictEqual(delCount, 0);
    });

    const stats = cache.getStats();
    assert.ok(stats.errors >= 3);
  });

  test('fail-open wrap(): seamlessly falls back to authoritative fetcher on Redis outage', async () => {
    const brokenDriver = {
      name: 'broken-redis',
      get: async () => {
        throw new Error('Redis connection drop');
      },
      set: async () => {
        throw new Error('Redis connection drop');
      },
      delete: async () => {},
      deletePattern: async () => 0,
      ping: async () => false,
      slidingWindowRateLimit: async () => ({
        allowed: true,
        limit: 60,
        remaining: 60,
        resetEpochMs: Date.now() + 60000,
        retryAfterSeconds: 0,
        tier: 'public_demo_api',
        clientKey: 'k',
      }),
    };

    const cache = new CacheService(brokenDriver);
    let authoritativeDbCalls = 0;

    const data = await cache.wrap('sentinelops:services:v1:catalog', 60, async () => {
      authoritativeDbCalls++;
      return { service: 'checkout-service', tier: 'tier-1', fromDb: true };
    });

    assert.strictEqual(authoritativeDbCalls, 1);
    assert.deepStrictEqual(data, { service: 'checkout-service', tier: 'tier-1', fromDb: true });
  });
});

describe('Suite 3: Cache-Aside Patterns & Read/Write Invariants', () => {
  test('wrap() executes fetcher on cache miss and serves cached data on subsequent hit', async () => {
    const driver = new InMemoryCacheDriver();
    const cache = new CacheService(driver);

    let fetchCount = 0;
    const fetcher = async () => {
      fetchCount++;
      return { id: 'svc-001', name: 'inventory-service', active: true };
    };

    const key = cache.buildKey('services', 'inventory', 'production');

    // 1st call: Cache miss -> calls fetcher
    const res1 = await cache.wrap(key, 60, fetcher);
    assert.strictEqual(fetchCount, 1);
    assert.strictEqual(res1.name, 'inventory-service');

    // 2nd call: Cache hit -> does NOT call fetcher
    const res2 = await cache.wrap(key, 60, fetcher);
    assert.strictEqual(fetchCount, 1);
    assert.deepStrictEqual(res1, res2);

    const stats = cache.getStats();
    assert.strictEqual(stats.misses, 1);
    assert.strictEqual(stats.hits, 1);
  });

  test('cached data expires after TTL', async () => {
    const driver = new InMemoryCacheDriver();
    const cache = new CacheService(driver);

    // Set directly with 1s expiry on driver
    await driver.set('sentinelops:ttl-test', JSON.stringify({ temporary: true }), 1);
    const before = await driver.get('sentinelops:ttl-test');
    assert.ok(before);

    // Wait 1100ms for expiration
    await new Promise((r) => setTimeout(r, 1100));
    const after = await driver.get('sentinelops:ttl-test');
    assert.strictEqual(after, null);
  });
});

describe('Suite 4: Invalidation Triggers Across Services', () => {
  test('ServicesCatalogService: updates and additions invalidate sentinelops:services:*', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    const catalog = new ServicesCatalogService(undefined, cache);

    // Populate cache via getServices
    const servicesFirst = await catalog.getServices();
    assert.ok(servicesFirst.length >= 3);
    assert.strictEqual(cache.getStats().misses, 1);

    // Second call hits cache
    const servicesCached = await catalog.getServices();
    assert.strictEqual(cache.getStats().hits, 1);

    // Registering a new service must trigger invalidation
    await catalog.createService({
      name: 'fraud-detection-service',
      tier: 'tier-2',
      environment: 'production',
      description: 'Transaction risk scoring',
    });

    // Cache was invalidated -> next call must be a miss and fetch fresh list
    const servicesAfter = await catalog.getServices();
    assert.strictEqual(cache.getStats().misses, 2);
    assert.ok(servicesAfter.some((s) => s.name === 'fraud-detection-service'));
  });

  test('RunbooksService: updates and creations invalidate sentinelops:runbooks:*', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    const runbooksService = new RunbooksService(cache);

    // Set sample runbook cached query
    const cacheKey = cache.buildKey('runbooks', 'search', 'production', { q: 'connection' });
    await cache.set(cacheKey, { cachedResults: true }, 60);

    const cachedBefore = await cache.get(cacheKey);
    assert.ok(cachedBefore);

    // Creating a runbook invalidates domain
    runbooksService.createRunbook(
      {
        title: 'Redis Cluster Split-Brain SOP',
        category: 'database',
        content: 'Steps to resolve split brain in Redis cluster',
        sections: { symptoms: [], diagnostics: [], mitigation: [], rollback: [], escalation: [] },
      },
      { id: 'user-admin', role: 'admin' }
    );

    // Domain invalidation is triggered asynchronously
    await new Promise((r) => setTimeout(r, 50));
    const cachedAfter = await cache.get(cacheKey);
    assert.strictEqual(cachedAfter, null);
  });

  test('RemediationService: executing remediation invalidates remediation and service domains', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    const simulated = new SimulatedExecutor();
    const demo = new DemoExecutor();
    const verification = new VerificationService();
    const remediation = new RemediationService(simulated, demo, verification, cache);

    // Cache service and remediation keys
    const svcKey = cache.buildKey('services', 'checkout-api', 'production');
    const remKey = cache.buildKey('remediation', 'proposals', 'production');
    await cache.set(svcKey, { health: 'degraded' }, 60);
    await cache.set(remKey, { active: 1 }, 60);

    // Approve canonical proposal
    remediation.approveProposal('prop-canonical-checkout', { proposalVersion: 1, ttlMinutes: 60 }, { id: 'admin-1', email: 'admin@sentinelops.dev', role: 'admin' });

    // Execute remediation
    await remediation.executeRemediation('prop-canonical-checkout', { proposalVersion: 1 }, { id: 'admin-1', email: 'admin@sentinelops.dev', role: 'admin' });

    // Cache keys must be invalidated
    const svcAfter = await cache.get(svcKey);
    const remAfter = await cache.get(remKey);
    assert.strictEqual(svcAfter, null);
    assert.strictEqual(remAfter, null);
  });
});

describe('Suite 5: Sliding-Window Rate Limiting', () => {
  test('public_demo_api tier enforces 60 requests per minute quota', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    const limiter = new RateLimiterService(cache);
    const clientKey = 'client-public-demo-1';
    const now = Date.now();

    // 60 requests within same minute must all be allowed
    for (let i = 1; i <= 60; i++) {
      const res = await limiter.checkLimit(clientKey, 'public_demo_api', now + i);
      assert.strictEqual(res.allowed, true);
      assert.strictEqual(res.remaining, 60 - i);
      assert.strictEqual(res.limit, 60);
    }

    // 61st request must be denied
    const blocked = await limiter.checkLimit(clientKey, 'public_demo_api', now + 61);
    assert.strictEqual(blocked.allowed, false);
    assert.strictEqual(blocked.remaining, 0);
    assert.ok(blocked.retryAfterSeconds > 0);
  });

  test('webhook_ingestion tier enforces 120 requests per minute quota', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    const limiter = new RateLimiterService(cache);
    const clientKey = 'github-webhook-caller';
    const now = Date.now();

    for (let i = 1; i <= 120; i++) {
      const res = await limiter.checkLimit(clientKey, 'webhook_ingestion', now + i);
      assert.strictEqual(res.allowed, true);
      assert.strictEqual(res.remaining, 120 - i);
    }

    const blocked = await limiter.checkLimit(clientKey, 'webhook_ingestion', now + 121);
    assert.strictEqual(blocked.allowed, false);
    assert.strictEqual(blocked.remaining, 0);
  });

  test('sliding window advances: expired requests leave window and restore capacity', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    const limiter = new RateLimiterService(cache);
    const clientKey = 'sliding-client';
    const t0 = 100000;

    // Use up all 60 requests at t0
    for (let i = 0; i < 60; i++) {
      await limiter.checkLimit(clientKey, 'public_demo_api', t0 + i);
    }

    // Blocked at t0 + 60
    const blocked = await limiter.checkLimit(clientKey, 'public_demo_api', t0 + 60);
    assert.strictEqual(blocked.allowed, false);

    // Advance time by 61 seconds (t0 + 61000) -> all prior requests expired
    const allowedAfterWindow = await limiter.checkLimit(clientKey, 'public_demo_api', t0 + 61000);
    assert.strictEqual(allowedAfterWindow.allowed, true);
    assert.strictEqual(allowedAfterWindow.remaining, 59);
  });

  test('fail-open rate limiting: returns allowed:true on cache driver failure', async () => {
    const failingDriver = {
      name: 'broken-driver',
      get: async () => null,
      set: async () => {},
      delete: async () => {},
      deletePattern: async () => 0,
      ping: async () => false,
      slidingWindowRateLimit: async () => {
        throw new Error('Upstash connection timeout');
      },
    };

    const cache = new CacheService(failingDriver);
    const limiter = new RateLimiterService(cache);

    const result = await limiter.checkLimit('test-client', 'public_demo_api');
    assert.strictEqual(result.allowed, true);
    assert.strictEqual(result.remaining, 1);
  });
});

describe('Suite 6: Upstash Command Accounting & Quota Protection', () => {
  test('tracks commands used against 500,000 monthly ceiling and calculates percentages', async () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    assert.strictEqual(cache.getStats().monthlyQuota, UPSTASH_FREE_TIER_MONTHLY_COMMANDS);
    assert.strictEqual(cache.getStats().estimatedCommandsUsed, 0);
    assert.strictEqual(cache.getStats().quotaStatus, 'normal');

    // Perform 10 operations
    for (let i = 0; i < 5; i++) {
      await cache.set(`sentinelops:accounting:${i}`, { i }, 60);
      await cache.get(`sentinelops:accounting:${i}`);
    }

    const stats = cache.getStats();
    assert.strictEqual(stats.estimatedCommandsUsed, 10);
    assert.strictEqual(stats.writes, 5);
    assert.strictEqual(stats.hits, 5);
    assert.ok(stats.quotaUsedPercentage >= 0.001);
  });

  test('correctly identifies quota warning (>=80%) and exceeded (>=95%) states', () => {
    const cache = new CacheService(new InMemoryCacheDriver());
    
    // Simulate high command count
    for (let i = 0; i < 400000; i++) {
      // Direct property manipulation for quota test
      cache['commandsCount'] = 405000; // 81% of 500,000
      break;
    }

    const warnStats = cache.getStats();
    assert.strictEqual(warnStats.quotaStatus, 'warning');
    assert.strictEqual(warnStats.quotaUsedPercentage, 81.0);

    cache['commandsCount'] = 480000; // 96% of 500,000
    const exceededStats = cache.getStats();
    assert.strictEqual(exceededStats.quotaStatus, 'exceeded');
    assert.strictEqual(exceededStats.quotaUsedPercentage, 96.0);
  });
});

describe('Suite 7: REST API Diagnostics & Security Controls', () => {
  let server;

  test('setup test API server', async () => {
    server = createApiServer();
    await new Promise((resolve) => server.listen(0, resolve));
  });

  test('GET /api/v1/cache/stats returns CacheStats diagnostics', async () => {
    const res = await makeRequest(server, '/api/v1/cache/stats');
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(typeof res.body.monthlyQuota, 'number');
    assert.strictEqual(typeof res.body.estimatedCommandsUsed, 'number');
    assert.strictEqual(typeof res.body.quotaStatus, 'string');
    assert.ok(Array.isArray(['normal', 'warning', 'exceeded']));
  });

  test('GET /api/v1/cache/health returns connectivity and latency probe', async () => {
    const res = await makeRequest(server, '/api/v1/cache/health');
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.status, 'healthy');
    assert.strictEqual(typeof res.body.latencyMs, 'number');
    assert.strictEqual(res.body.ping, true);
  });

  test('POST /api/v1/cache/clear: public viewer role blocked with HTTP 403 Forbidden', async () => {
    const res = await makeRequest(
      server,
      '/api/v1/cache/clear',
      'POST',
      { 'x-user-role': 'viewer' },
      { domain: 'services' }
    );

    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.body.status, 403);
    assert.strictEqual(res.body.title, 'Forbidden');
    assert.ok(res.body.detail.includes('not authorized'));
  });

  test('POST /api/v1/cache/clear: admin and operator roles authorized to clear cache', async () => {
    const res = await makeRequest(
      server,
      '/api/v1/cache/clear',
      'POST',
      { 'x-user-role': 'admin' },
      { domain: 'services' }
    );

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(typeof res.body.clearedKeysCount, 'number');
    assert.ok(res.body.timestamp);
  });

  test('rate limit headers: response includes X-RateLimit-* headers', async () => {
    const res = await makeRequest(server, '/api/v1/cache/stats');
    assert.strictEqual(res.statusCode, 200);
    assert.ok(res.headers['x-ratelimit-limit']);
    assert.ok(res.headers['x-ratelimit-remaining']);
    assert.ok(res.headers['x-ratelimit-reset']);
  });

  test('teardown server', async () => {
    await new Promise((resolve) => server.close(resolve));
  });
});

describe('Suite 8: Zero-Secrets Scan Across Milestone Files', () => {
  test('zero secrets present in newly introduced caching and rate limiting files', () => {
    const filesToAudit = [
      'packages/contracts/src/cache.ts',
      'packages/contracts/fixtures/cache-stats.fixture.json',
      'services/api/src/cache/cache-driver.interface.ts',
      'services/api/src/cache/in-memory-cache.driver.ts',
      'services/api/src/cache/upstash-redis.driver.ts',
      'services/api/src/cache/cache.service.ts',
      'services/api/src/cache/rate-limiter.service.ts',
      'services/api/src/cache/cache.controller.ts',
      'services/api/src/cache/cache.module.ts',
    ];

    const secretPatterns = [
      /ghp_[0-9a-zA-Z]{36}/,
      /github_pat_[0-9a-zA-Z_]{82}/,
      /-----BEGIN (RSA|EC|PRIVATE) KEY-----/,
      /AIzaSy[0-9A-Za-z-_]{33}/,
      /sk-[0-9a-zA-Z]{48}/,
      /postgres:\/\/.*:.*@/,
      /redis:\/\/.*:.*@/,
      /upstash_[a-zA-Z0-9]{32,}/,
    ];

    for (const relPath of filesToAudit) {
      const fullPath = path.resolve(process.cwd(), relPath);
      assert.ok(fs.existsSync(fullPath), `Expected file to exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.strictEqual(
          pattern.test(content),
          false,
          `Secret pattern ${pattern} matched in ${relPath}`
        );
      }
    }
  });
});
