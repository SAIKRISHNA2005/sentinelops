# SentinelOps — Configuration & Environment Variables Reference

> **Status:** Authoritative  
> **Traceability:** Spec §16.1, §16.2, §24; Phases 00–19 Prompts  
> **Last Updated:** 2026-10-29  

---

## 1. Server-Side Environment Variables (Spec §16.1)

Server-side variables reside in the root `.env` (or `.env.local`) during local development and in the hosted provider dashboard (Render / AWS) in production. They must **never** be prefixed with `NEXT_PUBLIC_`.

| Variable Name | Purpose & Spec Clause | Scope | Default Value | Example Value | Validation / Security Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `NODE_ENV` | Application runtime environment | Server | `development` | `production` | `development \| production \| test` |
| `PORT` | API HTTP listen port | Server | `3001` | `10000` | Integer > 0 (Render injects `PORT=10000`) |
| `DEMO_EXECUTION_PROFILE` | Runtime profile selection (§4) | Server | `local_compose` | `hosted_fixture` | `hosted_fixture \| local_compose \| ec2_proof` |
| `WORKER_ENABLED` | Enable PostgreSQL background job worker | Server | `true` | `false` | Boolean (`true \| false`). Must be `false` on Render Free |
| `EVIDENCE_SOURCE_MODE` | Observability data origin mode | Server | `local_telemetry` | `fixture` | `local_telemetry \| fixture` |
| `FRONTEND_URL` | Frontend origin for CORS and redirects | Server | `http://localhost:3000` | `https://sentinelops.vercel.app` | Valid HTTP/HTTPS URL |
| `CORS_ALLOWED_ORIGINS` | Comma-separated CORS allowed origins | Server | `http://localhost:3000` | `https://sentinelops.vercel.app` | Comma-separated exact origins |
| `LOG_LEVEL` | Pino structured logging threshold | Server | `info` | `debug` | `debug \| info \| warn \| error` |
| `DATABASE_URL` | PostgreSQL connection string (ADR-001) | Server | Local Compose URI | `postgres://user:pass@host:5432/db` | Required for live database connectivity |
| `SUPABASE_URL` | Supabase project API gateway URL | Server | Placeholder | `https://xyz.supabase.co` | HTTPS URL |
| `SUPABASE_ANON_KEY` | Supabase publishable anon client key | Server | Placeholder | `eyJ...` | Safe client key (starts with `eyJ`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase privileged admin secret | Server | Placeholder | `eyJ...` | **Privileged Secret** — Bypasses RLS; server-only |
| `SUPABASE_DATABASE_URL` | Supabase pooled connection string (port 6543) | Server | Placeholder | `postgres://...:6543/postgres` | Transaction pooler for application runtime |
| `SUPABASE_DIRECT_URL` | Supabase direct connection string (port 5432) | Server | Placeholder | `postgres://...:5432/postgres` | Direct connection for migrations |
| `ALLOW_DB_TARGET` | Database host allowlist for seed runner | Server | `localhost,127.0.0.1,postgres` | `localhost,postgres` | Comma-separated host allowlist |
| `REDIS_MODE` | Caching backend mode (ADR-003) | Server | `local` | `upstash` | `local \| upstash \| disabled` |
| `REDIS_URL` | Redis connection URI | Server | `redis://localhost:6379` | `rediss://default:pass@host:6379` | Required if `REDIS_MODE=local` |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST API endpoint | Server | Placeholder | `https://xyz.upstash.io` | HTTPS URL for Upstash REST |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST API bearer token | Server | Placeholder | Token string | **Privileged Secret** — Server-only |
| `LLM_EXTERNAL_DATA_ENABLED` | Safety circuit breaker for external LLMs | Server | `false` | `false` | Boolean; `false` locks to deterministic diagnostics |
| `LLM_PRIMARY_PROVIDER` | Primary LLM routing provider (ADR-004) | Server | `deterministic` | `openrouter` | `deterministic \| openrouter \| groq \| nvidia \| gemini \| ollama` |
| `LLM_FALLBACK_PROVIDERS` | Comma-separated fallback provider list | Server | `groq,openrouter` | `groq,openrouter` | Comma-separated provider slugs |
| `LLM_TIMEOUT_MS` | External LLM call timeout in milliseconds | Server | `30000` | `30000` | Integer > 0 |
| `LLM_MAX_OUTPUT_TOKENS` | Maximum LLM response output tokens | Server | `2000` | `2000` | Integer > 0 |
| `OPENROUTER_API_KEY` | OpenRouter API authentication key | Server | Placeholder | `sk-or-v1-...` | **Secret**; never blocks startup if omitted |
| `OPENROUTER_MODEL` | OpenRouter model identifier | Server | `anthropic/claude-3.5-sonnet` | `anthropic/claude-3.5-sonnet` | Valid OpenRouter model slug |
| `GROQ_API_KEY` | Groq inference API key | Server | Placeholder | `gsk_...` | **Secret**; never blocks startup if omitted |
| `GROQ_MODEL` | Groq model identifier | Server | `llama-3.3-70b-versatile` | `llama-3.3-70b-versatile` | Valid Groq model slug |
| `GEMINI_API_KEY` | Google Gemini API key | Server | Placeholder | Key string | **Secret**; never blocks startup if omitted |
| `GEMINI_MODEL` | Google Gemini model identifier | Server | `gemini-1.5-flash` | `gemini-1.5-flash` | Valid Gemini model slug |
| `NVIDIA_NIM_API_KEY` | NVIDIA NIM API catalog key | Server | Placeholder | `nvapi-...` | **Secret**; never blocks startup if omitted |
| `NVIDIA_NIM_MODEL` | NVIDIA NIM model identifier | Server | `meta/llama-3.1-70b-instruct` | Model slug | Valid NVIDIA model slug |
| `OLLAMA_BASE_URL` | Local Ollama endpoint | Server | `http://localhost:11434` | `http://localhost:11434` | HTTP URL |
| `OLLAMA_MODEL` | Local Ollama model slug | Server | `llama3.2:3b` | `llama3.2:3b` | String |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OpenTelemetry OTLP receiver endpoint | Server | `http://localhost:4318` | `http://otel-collector:4318` | OTLP HTTP endpoint (4318) |
| `OTEL_SERVICE_NAME` | OpenTelemetry service identifier | Server | `sentinelops-api` | `sentinelops-api` | String |
| `LOKI_BASE_URL` / `LOKI_URL` | Grafana Loki structured log endpoint | Server | `http://localhost:3100` | `http://loki:3100` | HTTP URL |
| `PROMETHEUS_BASE_URL` / `PROMETHEUS_URL` | Prometheus metrics endpoint | Server | `http://localhost:9090` | `http://prometheus:9090` | HTTP URL |
| `TEMPO_BASE_URL` / `TEMPO_URL` | Grafana Tempo distributed trace endpoint | Server | `http://localhost:3200` | `http://tempo:3200` | HTTP URL |
| `INGESTION_API_TOKEN` | Shared secret for telemetry log streaming | Server | Random 32-byte hex | Random 32-byte hex | **Secret**; verified via `X-Ingestion-Token` |
| `WEBHOOK_SIGNING_SECRET` | Secret for signed alerts & deployments | Server | Random 32-byte hex | Random 32-byte hex | **Secret**; used for HMAC signing |
| `GITHUB_WEBHOOK_SECRET` | Secret for GitHub App webhook HMAC | Server | Random 32-byte hex | Random 32-byte hex | **Secret**; verified via `X-Hub-Signature-256` |
| `DEMO_CONTROL_TOKEN` | Bearer token for demo service `/control/*` | Server | Random 32-byte hex | Random 32-byte hex | **Secret**; internal network only |
| `WORKER_POLL_INTERVAL_MS` | PostgreSQL durable queue polling interval | Server | `2000` | `2000` | Integer (ms) |
| `JOB_MAX_ATTEMPTS` | Maximum execution retries per background job | Server | `3` | `3` | Integer |
| `JOB_LEASE_SECONDS` | Lease duration before job recovery | Server | `120` | `120` | Integer (seconds) |
| `REMEDIATION_EXECUTION_MODE` | Remediation execution safety lock (ADR-006) | Server | `simulate` | `simulate` | **Locked to `simulate`** |
| `DEMO_MODE` | Enable synthetic scenario execution | Server | `true` | `true` | Boolean |
| `APPROVAL_POLICY` | Remediation approval policy | Server | `self_approve_allowed` | `require_other_user` | `self_approve_allowed \| require_other_user` |
| `APPROVAL_TTL_MINUTES` | Remediation approval validity window | Server | `30` | `30` | Integer (minutes) |
| `PROPOSAL_DEFAULT_EXPIRY_MINUTES` | Remediation proposal expiration window | Server | `60` | `60` | Integer (minutes) |
| `DEMO_CONTROL_BASE_URL_CHECKOUT` | Control URL for Checkout demo service | Server | `http://localhost:4001` | `http://demo-checkout:4001` | HTTP URL |
| `DEMO_CONTROL_BASE_URL_INVENTORY` | Control URL for Inventory demo service | Server | `http://localhost:4002` | `http://demo-inventory:4002` | HTTP URL |
| `DEMO_CONTROL_BASE_URL_NOTIFICATIONS` | Control URL for Notifications demo service | Server | `http://localhost:4003` | `http://demo-notifications:4003` | HTTP URL |

---

## 2. Browser-Side Environment Variables (Spec §16.2)

Browser-side variables reside in `apps/web/.env.local` during local development and in the Vercel project environment settings in production.

> [!CRITICAL]
> Only variables starting with `NEXT_PUBLIC_` are bundled into client-side code. Server credentials, database passwords, and private tokens must **never** be given the `NEXT_PUBLIC_` prefix.

| Variable Name | Purpose & Spec Clause | Scope | Default Value | Example Value | Security Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | NestJS API endpoint for client HTTP requests | Browser | `http://localhost:3001` | `https://api.sentinelops.dev/api/v1` | Must be a valid URL |
| `NEXT_PUBLIC_DEMO_EXECUTION_PROFILE` | Controls UI fixture badge and radar display | Browser | `local_compose` | `hosted_fixture` | `hosted_fixture \| local_compose` |
| `NEXT_PUBLIC_DEMO_MODE` | Enables cosmetic UI demo badges and notices | Browser | `true` | `true` | Boolean string (`true \| false`) |
| `NEXT_PUBLIC_APP_ENV` | Application environment label | Browser | `development` | `production` | `development \| preview \| production` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL for browser client | Browser | Optional | `https://xyz.supabase.co` | Public URL only |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable anonymous key | Browser | Optional | `eyJ...` | Publishable key only (never service role) |
