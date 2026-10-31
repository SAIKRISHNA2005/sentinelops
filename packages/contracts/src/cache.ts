/**
 * Redis Non-Authoritative Caching & Distributed Rate Limiting Contracts
 * Traceability: Spec Section 6 Feature 16, Spec Section 12, ADR-003, Spec §4.2
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead), Shylesh Kumar (Frontend Lead)
 */

export type CacheMode = 'local' | 'upstash' | 'in-memory' | 'disabled';

export type RateLimitTier = 'public_api' | 'webhook_ingestion' | 'admin' | 'public_demo_api' | 'operator_action';

export type QuotaStatus = 'nominal' | 'warning' | 'critical' | 'normal' | 'exceeded';

/**
 * Diagnostic metrics and Upstash quota accounting
 */
export interface CacheStats {
  mode: CacheMode;
  driver?: string;
  isAvailable?: boolean;
  hits: number;
  misses: number;
  writes: number;
  deletes: number;
  errors: number;
  hitRatio?: number;
  totalCommands?: number;
  estimatedCommandsUsed?: number;
  monthlyQuota?: number;
  quotaUsedPercentage?: number;
  upstashMonthlyBudget?: number;
  upstashUsagePercentage?: number;
  quotaStatus: QuotaStatus;
  lastError?: string | null;
  lastErrorTimestamp?: string | null;
  uptimeSeconds?: number;
}

/**
 * Result of a sliding-window rate limit evaluation
 */
export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetEpochMs: number;
  retryAfterSeconds: number;
  tier: RateLimitTier;
  clientKey: string;
}

/**
 * Configuration options for sliding-window rate limiting
 */
export interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
  tier?: RateLimitTier;
}

/**
 * Namespaces for deterministic, non-colliding cache keys (Spec Section 12)
 * Format: sentinelops:<domain>:v1:<service>:<env>:<params>
 */
export const CACHE_NAMESPACES = {
  METRICS: 'sentinelops:metrics:v1',
  HEALTH: 'sentinelops:health:v1',
  SERVICES: 'sentinelops:services:v1',
  PROVIDER_HEALTH: 'sentinelops:provider-health:v1',
  RUNBOOK_SEARCH: 'sentinelops:runbook-search:v1',
  RATE_LIMIT: 'sentinelops:rate-limit:v1',
} as const;

/**
 * Default Upstash Free Tier Command Budget (500,000 commands/month)
 */
export const UPSTASH_FREE_TIER_MONTHLY_COMMANDS = 500000;

/**
 * Default TTL values in seconds (Spec Section 12)
 */
export const CACHE_DEFAULT_TTLS = {
  health: 15,
  metrics: 30,
  provider_health: 30,
  services: 60,
  runbooks: 120,
  HEALTH_SNAPSHOT: 15,       // 15 seconds
  METRIC_SUMMARY: 30,        // 30 seconds
  PROVIDER_HEALTH: 30,       // 30 seconds
  SERVICES_METADATA: 120,    // 2 minutes
  RUNBOOK_SEARCH: 180,       // 3 minutes
} as const;
