/**
 * SentinelOps Cache and Rate Limiting Module
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import { CacheService } from './cache.service.ts';
import { RateLimiterService } from './rate-limiter.service.ts';
import { CacheController } from './cache.controller.ts';

export class CacheModule {
  public static readonly providers = [CacheService, RateLimiterService];
  public static readonly controllers = [CacheController];
}

