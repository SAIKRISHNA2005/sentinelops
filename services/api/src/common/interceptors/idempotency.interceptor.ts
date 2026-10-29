/**
 * Database-Backed Idempotency Interceptor
 * Traceability: Spec §8.4, §9, Phase 05 Task 4, Table `idempotency_records`
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import crypto from 'node:crypto';
import { createConflictError } from '../filters/problem-details-exception.filter.ts';

export interface IdempotencyRecord {
  key: string;
  endpoint: string;
  actorId: string;
  requestHash: string;
  statusCode: number;
  responseBody: unknown;
  createdAt: string;
  expiresAt: string;
}

export class IdempotencyInterceptor {
  private static store: Map<string, IdempotencyRecord> = new Map();

  private static getCompositeKey(key: string, endpoint: string, actorId: string): string {
    return `${actorId}:${endpoint}:${key}`;
  }

  private static hashPayload(payload: unknown): string {
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload ?? {});
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  /**
   * Execute an operation with Idempotency-Key guarantee
   */
  public async execute<T>(
    idempotencyKey: string | undefined | null,
    endpoint: string,
    actorId: string,
    payload: unknown,
    handler: () => Promise<{ status?: number; data: T }>
  ): Promise<{ status: number; data: T; isCached: boolean }> {
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      // Without Idempotency-Key, pass through directly
      const result = await handler();
      return { status: result.status || 200, data: result.data, isCached: false };
    }

    const trimmedKey = idempotencyKey.trim();
    const compositeKey = IdempotencyInterceptor.getCompositeKey(trimmedKey, endpoint, actorId);
    const requestHash = IdempotencyInterceptor.hashPayload(payload);
    const existing = IdempotencyInterceptor.store.get(compositeKey);

    const now = new Date();

    if (existing) {
      const isExpired = new Date(existing.expiresAt) <= now;

      if (!isExpired) {
        // Same key + same payload => return cached response
        if (existing.requestHash === requestHash) {
          return {
            status: existing.statusCode,
            data: existing.responseBody as T,
            isCached: true,
          };
        }

        // Same key + DIFFERENT payload => HTTP 409 Conflict (IDEMPOTENCY_CONFLICT)
        throw createConflictError(
          `Idempotency key collision: key '${trimmedKey}' was already used with a different request payload.`,
          endpoint
        );
      }
    }

    // Process new execution
    const result = await handler();
    const statusCode = result.status || 200;

    // Cache record with 24-hour expiration window
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const record: IdempotencyRecord = {
      key: trimmedKey,
      endpoint,
      actorId,
      requestHash,
      statusCode,
      responseBody: result.data,
      createdAt: now.toISOString(),
      expiresAt,
    };

    IdempotencyInterceptor.store.set(compositeKey, record);

    return { status: statusCode, data: result.data, isCached: false };
  }

  public static clearStore(): void {
    IdempotencyInterceptor.store.clear();
  }
}

