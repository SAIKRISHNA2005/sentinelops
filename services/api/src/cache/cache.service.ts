/**
 * Non-Authoritative Cache Orchestration Service
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 *
 * Invariant: "Postgres is Truth, Redis is Cache" (ADR-003)
 * Complete fail-open resilience on Redis downtime, timeout (>500ms), or connection loss.
 */

import type { ICacheDriver } from './cache-driver.interface.ts';
import { InMemoryCacheDriver } from './in-memory-cache.driver.ts';
import { UpstashRedisDriver } from './upstash-redis.driver.ts';
import type {
  CacheDomain,
  CacheMode,
  CacheStats,
  QuotaStatus,
} from '../contracts.ts';
import {
  UPSTASH_FREE_TIER_MONTHLY_COMMANDS,
  CACHE_DEFAULT_TTLS,
} from '../contracts.ts';

export class CacheService {
  private driver: ICacheDriver;
  private mode: CacheMode;
  private hits = 0;
  private misses = 0;
  private writes = 0;
  private deletes = 0;
  private errors = 0;
  private commandsCount = 0;
  private lastError: string | null = null;
  private lastErrorTimestamp: string | null = null;
  private readonly timeoutMs: number;

  constructor(
    customDriver?: ICacheDriver,
    options?: { mode?: CacheMode; timeoutMs?: number }
  ) {
    this.timeoutMs = options?.timeoutMs ?? 500;

    const requestedMode = (options?.mode || process.env.CACHE_MODE || '').toLowerCase() as CacheMode;

    if (customDriver) {
      this.driver = customDriver;
      this.mode = options?.mode || (customDriver.name as CacheMode);
      return;
    }

    if (requestedMode === 'disabled') {
      this.mode = 'disabled';
      this.driver = new InMemoryCacheDriver(); // Handled with no-ops in wrapper
    } else if (requestedMode === 'upstash') {
      this.mode = 'upstash';
      this.driver = new UpstashRedisDriver(undefined, undefined, this.timeoutMs);
    } else if (requestedMode === 'local') {
      this.mode = 'local';
      this.driver = new InMemoryCacheDriver();
    } else if (requestedMode === 'in-memory') {
      this.mode = 'in-memory';
      this.driver = new InMemoryCacheDriver();
    } else {
      // Auto-detect based on Upstash credentials
      if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
        this.mode = 'upstash';
        this.driver = new UpstashRedisDriver(undefined, undefined, this.timeoutMs);
      } else {
        this.mode = 'in-memory';
        this.driver = new InMemoryCacheDriver();
      }
    }
  }

  public getDriver(): ICacheDriver {
    return this.driver;
  }

  public getMode(): CacheMode {
    return this.mode;
  }

  /**
   * Deterministic namespaced keyspace generator
   * Format: sentinelops:<domain>:v1:<service>:<env>:<sortedParams>
   */
  public buildKey(
    domain: CacheDomain,
    service: string,
    env: string,
    params?: Record<string, string | number | boolean | undefined>
  ): string {
    const cleanDomain = domain.toLowerCase().trim();
    const cleanService = (service || 'global').toLowerCase().trim();
    const cleanEnv = (env || 'production').toLowerCase().trim();

    let paramSegment = 'all';
    if (params) {
      const keys = Object.keys(params).sort();
      const parts = keys
        .filter((k) => params[k] !== undefined)
        .map((k) => `${k}=${encodeURIComponent(String(params[k]))}`);
      if (parts.length > 0) {
        paramSegment = parts.join('&');
      }
    }

    return `sentinelops:${cleanDomain}:v1:${cleanService}:${cleanEnv}:${paramSegment}`;
  }

  /**
   * Fail-open read from cache
   */
  public async get<T = unknown>(key: string): Promise<T | null> {
    if (this.mode === 'disabled') {
      return null;
    }

    this.commandsCount++;
    try {
      const raw = await this.executeWithTimeout(this.driver.get(key));
      if (raw === null || raw === undefined) {
        this.misses++;
        return null;
      }
      this.hits++;
      return JSON.parse(raw) as T;
    } catch (err: unknown) {
      this.recordError(err);
      this.misses++;
      // Fail-open: return null so caller fetches from PostgreSQL
      return null;
    }
  }

  /**
   * Fail-open write to cache with bounded TTL (15s - 180s)
   */
  public async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    if (this.mode === 'disabled') {
      return;
    }

    const boundedTtl = this.boundTtl(ttlSeconds ?? CACHE_DEFAULT_TTLS.services);
    this.commandsCount++;
    this.writes++;

    try {
      const serialized = JSON.stringify(value);
      await this.executeWithTimeout(this.driver.set(key, serialized, boundedTtl));
    } catch (err: unknown) {
      this.recordError(err);
      // Fail-open: write failure does not throw or corrupt primary database
    }
  }

  /**
   * Fail-open cache deletion
   */
  public async delete(key: string): Promise<void> {
    if (this.mode === 'disabled') {
      return;
    }

    this.commandsCount++;
    this.deletes++;

    try {
      await this.executeWithTimeout(this.driver.delete(key));
    } catch (err: unknown) {
      this.recordError(err);
    }
  }

  /**
   * Invalidate all keys matching a domain
   */
  public async invalidateDomain(domain: CacheDomain): Promise<number> {
    return this.invalidatePattern(`sentinelops:${domain}:*`);
  }

  /**
   * Fail-open pattern invalidation
   */
  public async invalidatePattern(pattern: string): Promise<number> {
    if (this.mode === 'disabled') {
      return 0;
    }

    this.commandsCount++;
    try {
      const deleted = await this.executeWithTimeout(this.driver.deletePattern(pattern));
      this.deletes += deleted;
      return deleted;
    } catch (err: unknown) {
      this.recordError(err);
      return 0;
    }
  }

  /**
   * Cache-Aside Read/Write Pattern
   * Guarantees same data structure returned on hit vs miss.
   */
  public async wrap<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
  ): Promise<T> {
    if (this.mode === 'disabled') {
      return fetcher();
    }

    const cached = await this.get<T>(key);
    if (cached !== null && cached !== undefined) {
      return cached;
    }

    const fresh = await fetcher();
    // Cache fresh value asynchronously without blocking main flow
    await this.set(key, fresh, ttlSeconds);
    return fresh;
  }

  /**
   * Non-throwing health check probe
   */
  public async ping(): Promise<boolean> {
    if (this.mode === 'disabled') {
      return true;
    }

    try {
      return await this.executeWithTimeout(this.driver.ping());
    } catch {
      return false;
    }
  }

  /**
   * Upstash command accounting and telemetry stats
   */
  public getStats(): CacheStats {
    const monthlyQuota = UPSTASH_FREE_TIER_MONTHLY_COMMANDS;
    const quotaUsedPercentage = Number(
      ((this.commandsCount / monthlyQuota) * 100).toFixed(4)
    );

    let quotaStatus: QuotaStatus = 'normal';
    if (quotaUsedPercentage >= 95) {
      quotaStatus = 'exceeded';
    } else if (quotaUsedPercentage >= 80) {
      quotaStatus = 'warning';
    }

    return {
      hits: this.hits,
      misses: this.misses,
      writes: this.writes,
      deletes: this.deletes,
      errors: this.errors,
      estimatedCommandsUsed: this.commandsCount,
      monthlyQuota,
      quotaUsedPercentage,
      quotaStatus,
      mode: this.mode,
      lastError: this.lastError,
      lastErrorTimestamp: this.lastErrorTimestamp,
    };
  }

  public resetStats(): void {
    this.hits = 0;
    this.misses = 0;
    this.writes = 0;
    this.deletes = 0;
    this.errors = 0;
    this.commandsCount = 0;
    this.lastError = null;
    this.lastErrorTimestamp = null;
  }

  /**
   * Bounded TTL enforcement (Spec Section 12: 15s to 180s)
   */
  private boundTtl(ttlSeconds: number): number {
    return Math.min(180, Math.max(15, Math.floor(ttlSeconds)));
  }

  private async executeWithTimeout<T>(promise: Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | null = null;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Redis operation timed out after ${this.timeoutMs}ms`));
      }, this.timeoutMs);
    });

    try {
      return await Promise.race([promise, timeoutPromise]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private recordError(err: unknown): void {
    this.errors++;
    this.lastError = err instanceof Error ? err.message : String(err);
    this.lastErrorTimestamp = new Date().toISOString();
  }
}
