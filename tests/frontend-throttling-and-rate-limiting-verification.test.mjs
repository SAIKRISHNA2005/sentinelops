/**
 * Frontend Request Throttling, Retry/Backoff & Performance Profiling Verification Suite
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H, Appendix Q.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 *
 * Invariants Tested:
 * 1. Client-side consumption of X-RateLimit-* and Retry-After headers.
 * 2. ProblemDetailsClientError classifies HTTP 429 with isRateLimited=true and retryAfterSeconds.
 * 3. Exponential backoff and retry handling (requestWithRetry).
 * 4. In-flight request deduplication and coalescing (PerformanceProfiler).
 * 5. Upstash monthly command quota telemetry and status transitions.
 * 6. Zero-secrets audit across milestone files.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

import { ApiClient, ProblemDetailsClientError } from '../apps/web/lib/api-client.ts';
import {
  FALLBACK_CACHE_STATS,
  FALLBACK_CACHE_HEALTH,
  FALLBACK_RATE_LIMIT_STATE,
} from '../apps/web/lib/cache-fixtures.ts';
import { PerformanceProfiler } from '../apps/web/lib/performance-profiler.ts';
import { UPSTASH_FREE_TIER_MONTHLY_COMMANDS } from '../packages/contracts/src/cache.ts';

describe('Suite 1: API Client Rate Limit Header Parsing & Listener Notification', () => {
  test('extracts X-RateLimit-* headers and notifies registered listeners', async () => {
    let capturedState = null;

    // Mock fetch function that simulates API returning rate limit headers
    const mockFetch = async () => {
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      headers.set('x-ratelimit-limit', '60');
      headers.set('x-ratelimit-remaining', '42');
      headers.set('x-ratelimit-reset', '1793448120');

      return new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers,
      });
    };

    const client = new ApiClient({ fetchFn: mockFetch });

    const unsubscribe = client.onRateLimitChange((state) => {
      capturedState = state;
    });

    // Make an API call
    await client.getPing();

    assert.ok(capturedState);
    assert.strictEqual(capturedState.limit, 60);
    assert.strictEqual(capturedState.remaining, 42);
    assert.strictEqual(capturedState.resetEpochSeconds, 1793448120);
    assert.strictEqual(capturedState.isThrottled, false);

    unsubscribe();
  });

  test('correctly identifies throttled state when remaining is 0', async () => {
    let latestState = null;

    const mockFetch = async () => {
      const headers = new Headers();
      headers.set('Content-Type', 'application/json');
      headers.set('x-ratelimit-limit', '60');
      headers.set('x-ratelimit-remaining', '0');
      headers.set('x-ratelimit-reset', '1793448120');

      return new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers,
      });
    };

    const client = new ApiClient({ fetchFn: mockFetch });
    client.onRateLimitChange((s) => {
      latestState = s;
    });

    await client.getPing();

    assert.ok(latestState);
    assert.strictEqual(latestState.remaining, 0);
    assert.strictEqual(latestState.isThrottled, true);
  });
});

describe('Suite 2: HTTP 429 Handling, Retry-After Extraction & Exponential Backoff', () => {
  test('HTTP 429 response throws ProblemDetailsClientError with isRateLimited and retryAfterSeconds', async () => {
    const mockFetch = async () => {
      const headers = new Headers();
      headers.set('Content-Type', 'application/problem+json');
      headers.set('retry-after', '18');

      return new Response(
        JSON.stringify({
          type: 'https://sentinelops.dev/errors/rate-limit-exceeded',
          title: 'Too Many Requests',
          status: 429,
          detail: 'Rate limit exceeded. Please retry after 18 seconds.',
        }),
        {
          status: 429,
          headers,
        }
      );
    };

    const client = new ApiClient({ fetchFn: mockFetch });

    await assert.rejects(
      async () => {
        await client.getPing();
      },
      (err) => {
        assert.ok(err instanceof ProblemDetailsClientError);
        assert.strictEqual(err.status, 429);
        assert.strictEqual(err.isRateLimited, true);
        assert.strictEqual(err.retryAfterSeconds, 18);
        assert.ok(err.detail.includes('Rate limit exceeded'));
        return true;
      }
    );
  });

  test('requestWithRetry retries on 429 and succeeds on subsequent attempt', async () => {
    let callCount = 0;

    const mockFetch = async () => {
      callCount++;
      if (callCount === 1) {
        const headers = new Headers();
        headers.set('Content-Type', 'application/problem+json');
        headers.set('retry-after', '0'); // Immediate retry in test

        return new Response(
          JSON.stringify({
            status: 429,
            title: 'Too Many Requests',
            detail: 'Throttled',
          }),
          { status: 429, headers }
        );
      }

      return new Response(JSON.stringify({ recovered: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const client = new ApiClient({ fetchFn: mockFetch });
    const result = await client.requestWithRetry('/api/v1/test', {}, 2);

    assert.strictEqual(callCount, 2);
    assert.deepStrictEqual(result, { recovered: true });
  });

  test('requestWithRetry immediately throws non-429 errors without retrying', async () => {
    let callCount = 0;

    const mockFetch = async () => {
      callCount++;
      return new Response(
        JSON.stringify({
          status: 403,
          title: 'Forbidden',
          detail: 'Viewer role not permitted',
        }),
        { status: 403, headers: { 'Content-Type': 'application/problem+json' } }
      );
    };

    const client = new ApiClient({ fetchFn: mockFetch });

    await assert.rejects(
      async () => {
        await client.requestWithRetry('/api/v1/test', {}, 3);
      },
      (err) => {
        assert.ok(err instanceof ProblemDetailsClientError);
        assert.strictEqual(err.status, 403);
        assert.strictEqual(err.isForbidden, true);
        return true;
      }
    );

    // Call count must remain 1 (no retries on 403)
    assert.strictEqual(callCount, 1);
  });
});

describe('Suite 3: Client-Side Request Deduplication & In-Flight Coalescing', () => {
  test('coalesces identical simultaneous in-flight requests to share single execution', async () => {
    const profiler = new PerformanceProfiler();
    let networkExecutionCount = 0;

    const slowFetcher = async () => {
      networkExecutionCount++;
      await new Promise((r) => setTimeout(r, 40));
      return { payload: 'incident-list', count: 4 };
    };

    // 4 concurrent requests for the exact same key
    const [res1, res2, res3, res4] = await Promise.all([
      profiler.deduplicate('GET:/api/v1/incidents', slowFetcher),
      profiler.deduplicate('GET:/api/v1/incidents', slowFetcher),
      profiler.deduplicate('GET:/api/v1/incidents', slowFetcher),
      profiler.deduplicate('GET:/api/v1/incidents', slowFetcher),
    ]);

    // All callers receive identical results
    assert.deepStrictEqual(res1, res2);
    assert.deepStrictEqual(res2, res3);
    assert.deepStrictEqual(res3, res4);

    // Network fetch was invoked only once
    assert.strictEqual(networkExecutionCount, 1);

    const summary = profiler.getSummary();
    assert.strictEqual(summary.deduplicatedCount, 3);
  });

  test('cachedWrap returns cached item within TTL without executing fetcher', async () => {
    const profiler = new PerformanceProfiler();
    let fetchCount = 0;

    const fetcher = async () => {
      fetchCount++;
      return { id: 'svc-001', health: 'healthy' };
    };

    // 1st call: not cached
    const first = await profiler.cachedWrap('services-cache', 60, fetcher);
    assert.strictEqual(first.isCached, false);
    assert.strictEqual(fetchCount, 1);

    // 2nd call: cached
    const second = await profiler.cachedWrap('services-cache', 60, fetcher);
    assert.strictEqual(second.isCached, true);
    assert.strictEqual(fetchCount, 1);
    assert.deepStrictEqual(first.data, second.data);
  });
});

describe('Suite 4: Upstash Quota Telemetry & Diagnostics Model', () => {
  test('FALLBACK_CACHE_STATS conforms to canonical Upstash monthly budget', () => {
    assert.strictEqual(FALLBACK_CACHE_STATS.monthlyQuota, UPSTASH_FREE_TIER_MONTHLY_COMMANDS);
    assert.strictEqual(FALLBACK_CACHE_STATS.monthlyQuota, 500000);
    assert.strictEqual(typeof FALLBACK_CACHE_STATS.hits, 'number');
    assert.strictEqual(typeof FALLBACK_CACHE_STATS.misses, 'number');
    assert.strictEqual(typeof FALLBACK_CACHE_STATS.quotaUsedPercentage, 'number');
    assert.ok(['normal', 'warning', 'exceeded'].includes(FALLBACK_CACHE_STATS.quotaStatus));
  });

  test('getCacheStats and getCacheHealth return fallback data on network failure without throwing', async () => {
    // Client pointing to an unreachable endpoint
    const failingFetch = async () => {
      throw new Error('Connection refused');
    };

    const client = new ApiClient({ fetchFn: failingFetch });

    const stats = await client.getCacheStats();
    assert.strictEqual(stats.monthlyQuota, 500000);
    assert.strictEqual(stats.mode, 'in-memory');

    const health = await client.getCacheHealth();
    assert.strictEqual(health.status, 'healthy');
    assert.strictEqual(health.ping, true);
  });
});

describe('Suite 5: Latency Profiler Calculation & Percentiles', () => {
  test('calculates accurate average and P95 latency metrics', () => {
    const profiler = new PerformanceProfiler();

    // Log 20 samples with increasing latency
    for (let i = 1; i <= 20; i++) {
      profiler.recordSample('/api/v1/services', 'GET', i * 10, 200, i % 2 === 0);
    }

    const summary = profiler.getSummary();
    assert.strictEqual(summary.sampleCount, 20);
    assert.strictEqual(summary.minLatencyMs, 10);
    assert.strictEqual(summary.maxLatencyMs, 200);
    assert.strictEqual(summary.averageLatencyMs, 105);
    assert.strictEqual(summary.p95LatencyMs, 200);
    assert.strictEqual(summary.cacheHitRatio, 50);

    const recent = profiler.getRecentSamples();
    assert.strictEqual(recent.length, 20);
    assert.strictEqual(recent[0].durationMs, 200); // Most recent first
  });
});

describe('Suite 6: Zero-Secrets Scan Across Milestone Files', () => {
  test('zero secrets present in newly created or modified frontend files', () => {
    const filesToAudit = [
      'apps/web/lib/cache-fixtures.ts',
      'apps/web/lib/performance-profiler.ts',
      'apps/web/lib/api-client.ts',
      'apps/web/contexts/RateLimitContext.tsx',
      'apps/web/components/dashboard/RateLimitBanner.tsx',
      'apps/web/components/dashboard/UpstashQuotaCard.tsx',
      'apps/web/components/dashboard/PerformanceProfilerCard.tsx',
      'apps/web/components/dashboard/index.ts',
      'apps/web/components/providers/AppProviders.tsx',
      'apps/web/app/page.tsx',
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

