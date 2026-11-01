/**
 * Browser Environment Configuration Schema (Spec §16.2)
 * Validates frontend environment variables. Rejects any server-side credentials
 * to guarantee that private keys and database passwords never leak to client bundles.
 */

import { z } from 'zod';

export const BrowserConfigSchema = z.object({
  NEXT_PUBLIC_API_BASE_URL: z.string().url().default('http://localhost:3001'),
  NEXT_PUBLIC_DEMO_EXECUTION_PROFILE: z.enum(['hosted_fixture', 'local_compose']).default('local_compose'),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional(),
  NEXT_PUBLIC_DEMO_MODE: z.string().optional().default("true"),
  NEXT_PUBLIC_APP_ENV: z.string().optional().default("development"),
}).passthrough();

export type BrowserConfig = z.infer<typeof BrowserConfigSchema>;

/**
 * Validates public browser environment variables.
 * Explicitly guards against server secret leakage into browser runtime.
 */
export function validateBrowserConfig(rawEnv: Record<string, string | undefined>): BrowserConfig {
  const forbiddenServerKeys = [
    'DATABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'OPENAI_API_KEY',
    'ANTHROPIC_API_KEY',
    'GEMINI_API_KEY',
    'GITHUB_WEBHOOK_SECRET',
    'REDIS_URL',
  'SUPABASE_DATABASE_URL',
  'SUPABASE_DIRECT_URL',
  'OPENROUTER_API_KEY',
  'GROQ_API_KEY',
  'NVIDIA_NIM_API_KEY',
  'WEBHOOK_SIGNING_SECRET',
  'INGESTION_API_TOKEN',
  'INGESTION_TOKEN',
  'DEMO_CONTROL_TOKEN',
  'UPSTASH_REDIS_REST_TOKEN'
  ];

  const leakedKeys = forbiddenServerKeys.filter((key) => rawEnv[key] !== undefined && rawEnv[key] !== '');
  if (leakedKeys.length > 0) {
    throw new Error(
      `[Security Violation] Server secret keys detected in browser environment context: ${leakedKeys.join(', ')}`
    );
  }

  const result = BrowserConfigSchema.safeParse(rawEnv);
  if (!result.success) {
    const errorDetails = (result.error.issues || result.error.errors || [])
      .map((e) => `  - ${e.path.join('.')}: ${e.message}`)
      .join('\n');
    throw new Error(`[Configuration Error] Browser environment validation failed:\n${errorDetails}`);
  }
  return result.data;
}

