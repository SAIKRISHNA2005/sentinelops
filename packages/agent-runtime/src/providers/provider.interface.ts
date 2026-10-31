/**
 * LLM Provider Abstraction & Typed Error Taxonomy
 * Traceability: Spec §11.1, §11.3, Appendix F.1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { ProviderConfigStatus } from '@sentinelops/contracts';

export type LlmErrorType =
  | 'RATE_LIMIT'
  | 'AUTH'
  | 'INVALID_REQUEST'
  | 'OUTAGE'
  | 'TIMEOUT'
  | 'INVALID_OUTPUT';

export class LlmProviderError extends Error {
  public readonly errorType: LlmErrorType;
  public readonly retryable: boolean;
  public readonly statusCode?: number;
  public readonly providerName: string;
  public readonly modelId?: string;

  constructor(options: {
    errorType: LlmErrorType;
    message: string;
    providerName: string;
    modelId?: string;
    statusCode?: number;
    retryable?: boolean;
    cause?: unknown;
  }) {
    super(options.message);
    this.name = 'LlmProviderError';
    this.errorType = options.errorType;
    this.providerName = options.providerName;
    this.modelId = options.modelId;
    this.statusCode = options.statusCode;
    // AUTH errors are never retryable; OUTAGE, TIMEOUT, and RATE_LIMIT are retryable with backoff
    this.retryable = options.retryable ?? (options.errorType !== 'AUTH' && options.errorType !== 'INVALID_REQUEST');
  }
}

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LlmCompletionRequest {
  messages: LlmChatMessage[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'json' | 'text';
  timeoutMs?: number;
}

export interface LlmCompletionResponse {
  content: string;
  rawJson?: Record<string, unknown>;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  latencyMs: number;
  modelUsed: string;
  providerUsed: string;
}

export interface LlmProvider {
  readonly id: string;
  readonly name: string;
  isAvailable(): boolean;
  complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse>;
  getStatus(): ProviderConfigStatus;
}

