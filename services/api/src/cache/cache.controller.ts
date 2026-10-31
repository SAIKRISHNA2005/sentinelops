/**
 * Cache and Rate Limiting Diagnostics Controller
 * Traceability: Spec Section 12, ADR-003, ADR-005
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import { CacheService } from './cache.service.ts';
import { createForbiddenError } from '../common/filters/problem-details-exception.filter.ts';
import type { CacheDomain, CacheStats } from '../contracts.ts';

export interface ClearCacheDto {
  domain?: CacheDomain;
  pattern?: string;
}

export class CacheController {
  private readonly cacheService: CacheService;

  constructor(cacheService: CacheService = new CacheService()) {
    this.cacheService = cacheService;
  }

  public getStats(): CacheStats {
    return this.cacheService.getStats();
  }

  public async getHealth(): Promise<{
    status: 'healthy' | 'degraded';
    mode: string;
    ping: boolean;
    latencyMs: number;
    quotaUsedPercentage: number;
  }> {
    const start = Date.now();
    const healthy = await this.cacheService.ping();
    const latencyMs = Date.now() - start;
    const stats = this.cacheService.getStats();

    return {
      status: healthy ? 'healthy' : 'degraded',
      mode: this.cacheService.getMode(),
      ping: healthy,
      latencyMs,
      quotaUsedPercentage: stats.quotaUsedPercentage,
    };
  }

  public async clearCache(
    dto: ClearCacheDto,
    role: string = 'viewer'
  ): Promise<{ success: boolean; clearedKeysCount: number; timestamp: string }> {
    if (role !== 'admin' && role !== 'operator') {
      throw createForbiddenError('Public viewer role is not authorized to invalidate or clear cache keys.');
    }

    let cleared = 0;
    if (dto.domain) {
      cleared = await this.cacheService.invalidateDomain(dto.domain);
    } else if (dto.pattern) {
      cleared = await this.cacheService.invalidatePattern(dto.pattern);
    } else {
      cleared = await this.cacheService.invalidatePattern('sentinelops:*');
    }

    return {
      success: true,
      clearedKeysCount: cleared,
      timestamp: new Date().toISOString(),
    };
  }
}

