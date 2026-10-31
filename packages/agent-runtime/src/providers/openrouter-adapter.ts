/**
 * OpenRouter LLM Provider Adapter (OpenAI-Compatible API)
 * Traceability: Spec §11.1, §11.3, Task 1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  type LlmProvider,
  type LlmCompletionRequest,
  type LlmCompletionResponse,
  LlmProviderError,
} from './provider.interface.ts';
import type { ProviderConfigStatus } from '@sentinelops/contracts';

export interface OpenRouterConfig {
  apiKey?: string;
  baseUrl?: string;
  modelId?: string;
  timeoutMs?: number;
}

export class OpenRouterProvider implements LlmProvider {
  public readonly id = 'openrouter';
  public readonly name = 'OpenRouter AI Gateway';
  private readonly apiKey?: string;
  private readonly baseUrl: string;
  private readonly modelId: string;
  private readonly defaultTimeoutMs: number;
  private failureCount = 0;
  private lastSuccessAt?: string;

  constructor(config: OpenRouterConfig = {}) {
    this.apiKey = config.apiKey || process.env.OPENROUTER_API_KEY;
    this.baseUrl = config.baseUrl || process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
    this.modelId = config.modelId || process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash';
    this.defaultTimeoutMs = config.timeoutMs || 15000;
  }

  public isAvailable(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  public getStatus(): ProviderConfigStatus {
    const isConfigured = this.isAvailable();
    return {
      id: this.id,
      name: this.name,
      status: isConfigured ? 'configured' : 'disabled',
      healthy: isConfigured && this.failureCount < 3,
      modelId: this.modelId,
      lastSuccessAt: this.lastSuccessAt,
      failureCount: this.failureCount,
    };
  }

  public async complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    if (!this.apiKey) {
      throw new LlmProviderError({
        errorType: 'AUTH',
        message: 'OpenRouter API key is missing or unconfigured. Adapter disabled.',
        providerName: this.id,
        modelId: this.modelId,
        statusCode: 401,
        retryable: false,
      });
    }

    const timeoutMs = request.timeoutMs || this.defaultTimeoutMs;
    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    const startTime = Date.now();

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
          'HTTP-Referer': 'https://sentinelops.dev',
          'X-Title': 'SentinelOps AI Reliability Engine',
        },
        body: JSON.stringify({
          model: this.modelId,
          messages: request.messages,
          temperature: request.temperature ?? 0.1,
          max_tokens: request.maxTokens ?? 1500,
          response_format: request.responseFormat === 'json' ? { type: 'json_object' } : undefined,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutHandle);
      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        this.failureCount++;
        const status = response.status;

        if (status === 401 || status === 403) {
          throw new LlmProviderError({
            errorType: 'AUTH',
            message: `OpenRouter authentication rejected with status ${status}`,
            providerName: this.id,
            modelId: this.modelId,
            statusCode: status,
            retryable: false,
          });
        }

        if (status === 429) {
          throw new LlmProviderError({
            errorType: 'RATE_LIMIT',
            message: 'OpenRouter rate limit or credit quota exceeded (429)',
            providerName: this.id,
            modelId: this.modelId,
            statusCode: status,
            retryable: true,
          });
        }

        if (status >= 500) {
          throw new LlmProviderError({
            errorType: 'OUTAGE',
            message: `OpenRouter upstream service outage with HTTP ${status}`,
            providerName: this.id,
            modelId: this.modelId,
            statusCode: status,
            retryable: true,
          });
        }

        throw new LlmProviderError({
          errorType: 'INVALID_REQUEST',
          message: `OpenRouter request rejected with HTTP ${status}`,
          providerName: this.id,
          modelId: this.modelId,
          statusCode: status,
          retryable: false,
        });
      }

      const body = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      };

      const content = body.choices?.[0]?.message?.content || '';

      let rawJson: Record<string, unknown> | undefined;
      if (request.responseFormat === 'json') {
        try {
          rawJson = JSON.parse(content);
        } catch {
          this.failureCount++;
          throw new LlmProviderError({
            errorType: 'INVALID_OUTPUT',
            message: 'OpenRouter response failed JSON schema parse validation',
            providerName: this.id,
            modelId: this.modelId,
            retryable: false,
          });
        }
      }

      this.failureCount = 0;
      this.lastSuccessAt = new Date().toISOString();

      return {
        content,
        rawJson,
        usage: {
          promptTokens: body.usage?.prompt_tokens ?? 0,
          completionTokens: body.usage?.completion_tokens ?? 0,
          totalTokens: body.usage?.total_tokens ?? 0,
        },
        latencyMs,
        modelUsed: this.modelId,
        providerUsed: this.id,
      };
    } catch (err: unknown) {
      clearTimeout(timeoutHandle);

      if (err instanceof LlmProviderError) {
        throw err;
      }

      this.failureCount++;
      const isAbort = (err as Error)?.name === 'AbortError';

      if (isAbort) {
        throw new LlmProviderError({
          errorType: 'TIMEOUT',
          message: `OpenRouter request timed out after ${timeoutMs}ms`,
          providerName: this.id,
          modelId: this.modelId,
          statusCode: 408,
          retryable: true,
          cause: err,
        });
      }

      throw new LlmProviderError({
        errorType: 'OUTAGE',
        message: (err as Error)?.message || 'Network transport failure contacting OpenRouter',
        providerName: this.id,
        modelId: this.modelId,
        retryable: true,
        cause: err,
      });
    }
  }
}

