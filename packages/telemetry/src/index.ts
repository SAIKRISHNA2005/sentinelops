/**
 * SentinelOps Telemetry & Structured Logging Factory
 * Enforces zero-secrets logging via automated path redaction and attaches
 * correlation/request IDs for cross-service distributed tracing.
 * Traceability: Spec §14, §15, Appendix O.4
 */

import crypto from 'node:crypto';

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
 * Redacts values in nested objects based on matching keys.
 */
export function redactObject(obj: unknown, paths: string[] = DEFAULT_REDACT_PATHS): unknown {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => redactObject(item, paths));
  }

  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
    const isSensitive = paths.some((path) => {
      const target = path.split('.').pop()?.toLowerCase();
      return target === key.toLowerCase() || key.toLowerCase().includes('secret') || key.toLowerCase().includes('password');
    });

    if (isSensitive) {
      result[key] = '[REDACTED]';
    } else if (typeof val === 'object' && val !== null) {
      result[key] = redactObject(val, paths);
    } else {
      result[key] = val;
    }
  }
  return result;
}

/**
 * Creates a structured JSON logger adhering to OTel / Pino standards.
 */
export function createLogger(options: LoggerOptions = {}) {
  const serviceName = options.serviceName || process.env.SERVICE_NAME || 'sentinelops-service';
  const level = options.level || process.env.LOG_LEVEL || 'info';
  const redactPaths = options.redactPaths || DEFAULT_REDACT_PATHS;

  function log(lvl: string, msg: string, metadata: Record<string, unknown> = {}, correlationId?: string) {
    const sanitizedMeta = redactObject(metadata, redactPaths) as Record<string, unknown>;
    const payload: StructuredLogMessage = {
      level: lvl,
      time: new Date().toISOString(),
      service: serviceName,
      correlationId: correlationId || getCorrelationId(),
      msg,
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
    debug: (msg: string, meta?: Record<string, unknown>, cid?: string) => (level === 'debug' ? log('debug', msg, meta, cid) : null),
    info: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('info', msg, meta, cid),
    warn: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('warn', msg, meta, cid),
    error: (msg: string, meta?: Record<string, unknown>, cid?: string) => log('error', msg, meta, cid),
  };
}

/**
 * Extracts or generates a W3C / correlation ID for request tracing.
 */
export function getCorrelationId(headers: Record<string, string | undefined> = {}): string {
  return headers['x-correlation-id'] || headers['x-request-id'] || crypto.randomUUID();
}

