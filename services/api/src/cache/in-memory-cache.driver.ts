/**
 * In-Memory Non-Authoritative Cache & Sliding-Window Driver
 * Traceability: Spec Section 12, ADR-003 (Fail-open fallback driver)
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import type { ICacheDriver } from './cache-driver.interface.ts';
import type { RateLimitResult, RateLimitTier } from '../contracts.ts';

interface CacheEntry {
  value: string;
  expiresAtMs: number;
}

export class InMemoryCacheDriver implements ICacheDriver {
  public readonly name = 'in-memory';
  private store = new Map<string, CacheEntry>();
  private rateLimitBuckets = new Map<string, number[]>();

  public async get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAtMs) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  public async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    const expiresAtMs = Date.now() + Math.max(1, ttlSeconds) * 1000;
    this.store.set(key, { value, expiresAtMs });
  }

  public async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  public async deletePattern(pattern: string): Promise<number> {
    let deletedCount = 0;
    const regexPattern = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    for (const key of this.store.keys()) {
      if (regexPattern.test(key)) {
        this.store.delete(key);
        deletedCount++;
      }
    }
    return deletedCount;
  }

  public async ping(): Promise<boolean> {
    return true;
  }

  public async slidingWindowRateLimit(
    key: string,
    nowMs: number,
    windowMs: number,
    maxLimit: number,
    tier: RateLimitTier
  ): Promise<RateLimitResult> {
    const windowStartMs = nowMs - windowMs;
    const existing = this.rateLimitBuckets.get(key) || [];

    // Filter out timestamps outside the sliding window
    const activeTimestamps = existing.filter((ts) => ts > windowStartMs);

    if (activeTimestamps.length >= maxLimit) {
      const oldestInWindow = activeTimestamps[0] || nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + windowMs - nowMs) / 1000));
      this.rateLimitBuckets.set(key, activeTimestamps);

      return {
        allowed: false,
        limit: maxLimit,
        remaining: 0,
        resetEpochMs: oldestInWindow + windowMs,
        retryAfterSeconds,
        tier,
        clientKey: key,
      };
    }

    // Record this request
    activeTimestamps.push(nowMs);
    this.rateLimitBuckets.set(key, activeTimestamps);

    return {
      allowed: true,
      limit: maxLimit,
      remaining: Math.max(0, maxLimit - activeTimestamps.length),
      resetEpochMs: nowMs + windowMs,
      retryAfterSeconds: 0,
      tier,
      clientKey: key,
    };
  }

  /**
   * Diagnostic helper to inspect active store size
   */
  public size(): number {
    return this.store.size;
  }

  /**
   * Diagnostic helper to reset store
   */
  public clear(): void {
    this.store.clear();
    this.rateLimitBuckets.clear();
  }
}
