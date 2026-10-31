/**
 * Multi-Provider Router with Circuit Breakers & Fallback Chains
 * Traceability: Spec §11.3, Task 1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  type LlmProvider,
  type LlmCompletionRequest,
  type LlmCompletionResponse,
  LlmProviderError,
} from './provider.interface.ts';
import type { ProviderConfigStatus } from '@sentinelops/contracts';

export interface ProviderRouterOptions {
  providers: LlmProvider[];
  maxRetriesPerProvider?: number;
  cooldownPeriodMs?: number;
}

export class LlmProviderRouter {
  private readonly providers: LlmProvider[];
  private readonly maxRetries: number;
  private readonly cooldownPeriodMs: number;
  private readonly cooldowns = new Map<string, number>();

  constructor(options: ProviderRouterOptions) {
    this.providers = options.providers;
    this.maxRetries = options.maxRetriesPerProvider ?? 2;
    this.cooldownPeriodMs = options.cooldownPeriodMs ?? 30000;
  }

  public getProviders(): readonly LlmProvider[] {
    return this.providers;
  }

  public getProviderStatuses(): ProviderConfigStatus[] {
    const now = Date.now();
    return this.providers.map((p) => {
      const status = p.getStatus();
      const cooldownUntil = this.cooldowns.get(p.id);
      if (cooldownUntil && cooldownUntil > now) {
        status.healthy = false;
        status.cooldownUntil = new Date(cooldownUntil).toISOString();
      }
      return status;
    });
  }

  public async complete(request: LlmCompletionRequest): Promise<{
    response: LlmCompletionResponse;
    attempts: Array<{ provider: string; status: 'ok' | 'failed'; error?: string }>;
    fallbackUsed: boolean;
  }> {
    const attempts: Array<{ provider: string; status: 'ok' | 'failed'; error?: string }> = [];
    const now = Date.now();

    for (const provider of this.providers) {
      if (!provider.isAvailable()) {
        continue;
      }

      const cooldown = this.cooldowns.get(provider.id);
      if (cooldown && cooldown > now) {
        // Provider is in active circuit breaker cooldown
        continue;
      }

      let attempt = 0;
      while (attempt <= this.maxRetries) {
        try {
          const response = await provider.complete(request);
          attempts.push({ provider: provider.id, status: 'ok' });
          this.cooldowns.delete(provider.id);

          return {
            response,
            attempts,
            fallbackUsed: attempts.length > 1,
          };
        } catch (err: unknown) {
          attempt++;
          const error = err as LlmProviderError;
          attempts.push({
            provider: provider.id,
            status: 'failed',
            error: error.message || 'Unknown error',
          });

          // AUTH errors are fatal to this provider: NO retries, immediately cooldown & break to next provider
          if (error.errorType === 'AUTH') {
            this.cooldowns.set(provider.id, Date.now() + this.cooldownPeriodMs * 2);
            break;
          }

          // If provider exhausted retries or error is non-retryable
          if (!error.retryable || attempt > this.maxRetries) {
            this.cooldowns.set(provider.id, Date.now() + this.cooldownPeriodMs);
            break;
          }

          // Brief jitter delay before retry
          await new Promise((r) => setTimeout(r, 50 * attempt));
        }
      }
    }

    throw new LlmProviderError({
      errorType: 'OUTAGE',
      message: 'All configured LLM providers failed or exhausted cooldown deadlines. Fallback to deterministic engine required.',
      providerName: 'router',
      retryable: false,
    });
  }
}

