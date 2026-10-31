/**
 * Distributed Sliding-Window Rate Limiter Service
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 *
 * Enforces per-client quotas:
 * - Public Demo API: 60 req/min
 * - Webhook Ingestion: 120 req/min
 * - Operator Actions: 30 req/min
 *
 * Invariant: Fail-open on Redis timeout or outage (ADR-003).
 */

import { CacheService } from './cache.service.ts';
import type { RateLimitResult, RateLimitTier } from '../contracts.ts';

interface TierConfig {
  maxLimit: number;
  windowMs: number;
}

export class RateLimiterService {
  private readonly cacheService: CacheService;

  private readonly tierConfigs: Record<RateLimitTier, TierConfig> = {
    public_demo_api: {
      maxLimit: 60,
      windowMs: 60_000,
    },
    webhook_ingestion: {
      maxLimit: 120,
      windowMs: 60_000,
    },
    operator_action: {
      maxLimit: 30,
      windowMs: 60_000,
    },
  };

  constructor(cacheService: CacheService = new CacheService()) {
    this.cacheService = cacheService;
  }

  public getCacheService(): CacheService {
    return this.cacheService;
  }

  /**
   * Check and increment sliding-window rate limit
   */
  public async checkLimit(
    clientIdentifier: string,
    tier: RateLimitTier = 'public_demo_api',
    nowMs: number = Date.now()
  ): Promise<RateLimitResult> {
    const config = this.tierConfigs[tier] || this.tierConfigs.public_demo_api;
    const cleanId = (clientIdentifier || 'anonymous').replace(/[^a-zA-Z0-9_.-]/g, '_');
    const storageKey = `sentinelops:ratelimit:v1:${tier}:${cleanId}`;

    if (this.cacheService.getMode() === 'disabled') {
      return {
        allowed: true,
        limit: config.maxLimit,
        remaining: config.maxLimit,
        resetEpochMs: nowMs + config.windowMs,
        retryAfterSeconds: 0,
        tier,
        clientKey: storageKey,
      };
    }

    try {
      const driver = this.cacheService.getDriver();
      return await driver.slidingWindowRateLimit(
        storageKey,
        nowMs,
        config.windowMs,
        config.maxLimit,
        tier
      );
    } catch (err: unknown) {
      // Fail-open resilience: never block requests if Redis is down
      console.warn(`[RateLimiterService] Warning: Rate limiting check failed; failing open:`, err);
      return {
        allowed: true,
        limit: config.maxLimit,
        remaining: 1,
        resetEpochMs: nowMs + config.windowMs,
        retryAfterSeconds: 0,
        tier,
        clientKey: storageKey,
      };
    }
  }
}

