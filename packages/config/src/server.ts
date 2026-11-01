/**
 * Server Environment Configuration Schema (Spec §16.1)
 * Enforces strict fail-fast validation on required keys while ensuring optional
 * provider keys never block application startup.
 */

import { z } from 'zod';

export const ServerConfigSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DEMO_EXECUTION_PROFILE: z.enum(['hosted_fixture', 'local_compose', 'ec2_proof']).default('local_compose'),
  EVIDENCE_SOURCE_MODE: z.enum(['fixture', 'live']).default('fixture'),
  
  // Binding constraint: automated actions against live infrastructure are strictly forbidden
  REMEDIATION_EXECUTION_MODE: z.enum(['simulate', 'demo']).default('simulate'),
  
  WORKER_ENABLED: z.string().transform((v) => v === 'true' || v === '1').default('true'),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().optional(),

  // Optional AI Provider & Supabase Keys - Must NEVER block startup if omitted
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GITHUB_WEBHOOK_SECRET: z.string().optional(),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
}).passthrough().superRefine((data, ctx) => {
  // If live evidence mode is chosen, database URL must be present
  if (data.EVIDENCE_SOURCE_MODE === 'live' && !data.DATABASE_URL) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'DATABASE_URL is required when EVIDENCE_SOURCE_MODE is set to "live"',
      path: ['DATABASE_URL']
    });
  }
});

export type ServerConfig = z.infer<typeof ServerConfigSchema>;

/**
 * Validates process environment against the server schema.
 * Fails fast with descriptive errors on invalid or missing required variables.
 */
export function validateServerConfig(rawEnv: Record<string, string | undefined> = process.env): ServerConfig {
  const result = ServerConfigSchema.safeParse(rawEnv);
  if (!result.success) {
    const errorDetails = (result.error.issues || result.error.errors || [])
      .map((e) => `  - ${e.path.join('.')}: ${e.message}`)
      .join('\n');
    throw new Error(`[Configuration Error] Server environment validation failed:\n${errorDetails}`);
  }
  return result.data;
}

/**
 * Redacts all secret values from a configuration object for safe logging.
 */
export function maskSecrets(config: Record<string, unknown>): Record<string, unknown> {
  const masked: Record<string, unknown> = {};
  const secretKeywords = ['KEY', 'SECRET', 'PASSWORD', 'TOKEN', 'DATABASE_URL'];

  for (const [key, value] of Object.entries(config)) {
    const isSecret = secretKeywords.some((keyword) => key.toUpperCase().includes(keyword));
    if (isSecret && typeof value === 'string' && value.length > 0) {
      masked[key] = value.length > 8 ? `${value.substring(0, 4)}...[REDACTED]` : '[REDACTED]';
    } else {
      masked[key] = value;
    }
  }
  return masked;
}

