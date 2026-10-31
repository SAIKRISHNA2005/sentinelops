/**
 * Upstash REST Redis Driver
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import type { ICacheDriver } from './cache-driver.interface.ts';
import type { RateLimitResult, RateLimitTier } from '../contracts.ts';

export class UpstashRedisDriver implements ICacheDriver {
  public readonly name = 'upstash';
  private restUrl: string;
  private token: string;
  private timeoutMs: number;

  constructor(restUrl?: string, token?: string, timeoutMs: number = 500) {
    this.restUrl = (restUrl || process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
    this.token = token || process.env.UPSTASH_REDIS_REST_TOKEN || '';
    this.timeoutMs = timeoutMs;
  }

  private async executeCommand<T>(command: (string | number)[]): Promise<T> {
    if (!this.restUrl || !this.token) {
      throw new Error('Upstash REST credentials not configured');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.restUrl}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Upstash HTTP Error ${response.status}: ${response.statusText}`);
      }

      const body = (await response.json()) as { result?: T; error?: string };
      if (body.error) {
        throw new Error(`Upstash Command Error: ${body.error}`);
      }

      return body.result as T;
    } finally {
      clearTimeout(timeout);
    }
  }

  public async get(key: string): Promise<string | null> {
    return this.executeCommand<string | null>(['GET', key]);
  }

  public async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    await this.executeCommand<string>(['SET', key, value, 'EX', Math.max(1, ttlSeconds)]);
  }

  public async delete(key: string): Promise<void> {
    await this.executeCommand<number>(['DEL', key]);
  }

  public async deletePattern(pattern: string): Promise<number> {
    // Upstash REST does not recommend SCAN in single request; use KEYS if small or pattern
    const keys = await this.executeCommand<string[]>(['KEYS', pattern]);
    if (!keys || keys.length === 0) return 0;
    await this.executeCommand<number>(['DEL', ...keys]);
    return keys.length;
  }

  public async ping(): Promise<boolean> {
    try {
      const res = await this.executeCommand<string>(['PING']);
      return res === 'PONG';
    } catch {
      return false;
    }
  }

  public async slidingWindowRateLimit(
    key: string,
    nowMs: number,
    windowMs: number,
    maxLimit: number,
    tier: RateLimitTier
  ): Promise<RateLimitResult> {
    const windowStartMs = nowMs - windowMs;
    const uniqueMember = `${nowMs}-${Math.random().toString(36).substring(2, 8)}`;
    const windowSeconds = Math.ceil(windowMs / 1000);

    // Multi-step sliding window pipeline in Upstash
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const pipelineCommands = [
        ['ZREMRANGEBYSCORE', key, '0', String(windowStartMs)],
        ['ZCARD', key],
        ['ZADD', key, String(nowMs), uniqueMember],
        ['EXPIRE', key, String(windowSeconds)],
      ];

      const response = await fetch(`${this.restUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pipelineCommands),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Upstash Pipeline Error ${response.status}`);
      }

      const results = (await response.json()) as Array<{ result?: unknown; error?: string }>;
      const currentCount = Number(results[1]?.result || 0);

      if (currentCount >= maxLimit) {
        const retryAfterSeconds = Math.max(1, windowSeconds);
        return {
          allowed: false,
          limit: maxLimit,
          remaining: 0,
          resetEpochMs: nowMs + windowMs,
          retryAfterSeconds,
          tier,
          clientKey: key,
        };
      }

      return {
        allowed: true,
        limit: maxLimit,
        remaining: Math.max(0, maxLimit - currentCount - 1),
        resetEpochMs: nowMs + windowMs,
        retryAfterSeconds: 0,
        tier,
        clientKey: key,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
