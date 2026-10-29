/**
 * SentinelOps Telemetry & Structured Logging Factory
 * Enforces zero-secrets logging via automated path redaction and attaches
 * correlation/request IDs for cross-service distributed tracing.
 * Traceability: Spec §14, §15, Appendix F.1, Appendix O.4
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import crypto from 'node:crypto';
import { Redactor } from './redactor.ts';

export * from './redactor.ts';

export const DEFAULT_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'authorization',
  'cookie',
  'password',
  'token',
  'secret',
  'key',
  'apiKey',
  'api_key',
  'service_role_key',
  'database_url',
];

export interface LoggerOptions {
  serviceName?: string;
  level?: string;
  redactPaths?: string[];
}

export interface StructuredLogMessage {
  level: string;
  time: string;
  service: string;
  correlationId?: string;
  msg: string;
  [key: string]: unknown;
}

/**
 * Redacts values in nested objects based on matching keys and regex pattern detection.
 */
export function redactObject(obj: unknown, paths: string[] = DEFAULT_REDACT_PATHS): unknown {
  return Redactor.redactObject(obj);
}

/**
 * Redacts sensitive patterns in a single string.
 */
export function redactString(text: string): string {
  return Redactor.redactString(text);
}

/**
 * Returns correlation ID from header or generates a random UUID v4
 */
export function getCorrelationId(headers: Record<string, string | string[] | undefined> = {}): string {
  const headerVal =
    headers['x-correlation-id'] ||
    headers['X-Correlation-ID'] ||
    headers['x-request-id'] ||
    headers['X-Request-ID'];
  if (typeof headerVal === 'string' && headerVal.trim().length > 0) {
    return headerVal.trim();
  }
  return crypto.randomUUID();
}

/**
 * Creates a structured JSON logger adhering to OTel / Pino standards.
 */
export function createLogger(options: LoggerOptions = {}) {
  const serviceName = options.serviceName || process.env.SERVICE_NAME || 'sentinelops-service';
  const level = options.level || process.env.LOG_LEVEL || 'info';

  function log(lvl: string, msg: string, metadata: Record<string, unknown> = {}, correlationId?: string) {
    const sanitizedMeta = Redactor.redactObject(metadata) as Record<string, unknown>;
    const sanitizedMsg = Redactor.redactString(msg);
    const payload: StructuredLogMessage = {
      level: lvl,
      time: new Date().toISOString(),
      service: serviceName,
      correlationId: correlationId || getCorrelationId(),
      msg: sanitizedMsg,
      ...sanitizedMeta,
    };
    // Format as single-line JSON log entry for Loki / CloudWatch ingest
    const output = JSON.stringify(payload);
    if (lvl === 'error') {
      console.error(output);
    } else if (lvl === 'warn') {
      console.warn(output);
    } else {
      console.log(output);
    }
    return payload;
  }

  return {
    debug: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('debug', msg, meta, cid),
    info: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('info', msg, meta, cid),
    warn: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('warn', msg, meta, cid),
    error: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('error', msg, meta, cid),
  };
}
