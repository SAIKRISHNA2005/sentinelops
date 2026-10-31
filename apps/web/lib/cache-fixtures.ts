/**
 * Offline & Demonstration Fixtures for Cache Diagnostics & Rate Limiting
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import type { CacheStats } from './contracts.ts';
import { UPSTASH_FREE_TIER_MONTHLY_COMMANDS } from './contracts.ts';

export const FALLBACK_CACHE_STATS: CacheStats = {
  hits: 1420,
  misses: 310,
  writes: 280,
  deletes: 15,
  errors: 0,
  estimatedCommandsUsed: 2025,
  monthlyQuota: UPSTASH_FREE_TIER_MONTHLY_COMMANDS,
  quotaUsedPercentage: 0.405,
  quotaStatus: 'normal',
  mode: 'in-memory',
  lastError: null,
  lastErrorTimestamp: null,
};

export const FALLBACK_CACHE_HEALTH = {
  status: 'healthy' as const,
  mode: 'in-memory',
  ping: true,
  latencyMs: 1.2,
  quotaUsedPercentage: 0.405,
};

export interface ClientRateLimitState {
  limit: number;
  remaining: number;
  resetEpochSeconds: number;
  retryAfterSeconds?: number;
  isThrottled: boolean;
  tier: string;
  lastUpdated: string;
}

export const FALLBACK_RATE_LIMIT_STATE: ClientRateLimitState = {
  limit: 60,
  remaining: 54,
  resetEpochSeconds: Math.floor(Date.now() / 1000) + 45,
  retryAfterSeconds: 0,
  isThrottled: false,
  tier: 'public_demo_api',
  lastUpdated: new Date().toISOString(),
};

