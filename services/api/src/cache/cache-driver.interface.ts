/**
 * Cache Driver Interface
 * Traceability: Spec Section 12, ADR-003
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import type { RateLimitResult, RateLimitTier } from '../contracts.ts';

export interface ICacheDriver {
  readonly name: string;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
  deletePattern(pattern: string): Promise<number>;
  ping(): Promise<boolean>;
  slidingWindowRateLimit(
    key: string,
    nowMs: number,
    windowMs: number,
    maxLimit: number,
    tier: RateLimitTier
  ): Promise<RateLimitResult>;
}
