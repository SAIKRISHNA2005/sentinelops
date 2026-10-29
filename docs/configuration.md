# SentinelOps — Configuration & Environment Variables Reference

> **Traceability:** Spec §16.1, §16.2  
> **Status:** Authoritative  

---

## 1. Server-Side Environment Variables (Spec §16.1)

| Variable Name | Purpose | Scope | Required? | Default | Example | Validation Rule |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `PORT` | API listen port | Server | No | `3001` | `3001` | Integer > 0 |
| `NODE_ENV` | Runtime environment | Server | No | `development` | `production` | `development\|production\|test` |
| `DEMO_EXECUTION_PROFILE` | Runtime profile selection | Server | No | `local_compose` | `hosted_fixture` | `hosted_fixture\|local_compose\|ec2_proof` |
| `EVIDENCE_SOURCE_MODE` | Signal ingestion source | Server | No | `fixture` | `live` | `fixture\|live` |
| `REMEDIATION_EXECUTION_MODE` | Remediation safety lock | Server | Yes | `simulate` | `simulate` | Must be `simulate` or `demo` |
| `WORKER_ENABLED` | Enable background worker | Server | No | `true` | `true` | Boolean (`true\|false`) |
| `DATABASE_URL` | PostgreSQL connection string | Server | Cond. | None | `postgres://user:pass@localhost:5432/db` | Required if `EVIDENCE_SOURCE_MODE=live` |
| `REDIS_URL` | Redis cache connection string | Server | No | `redis://localhost:6379` | `redis://localhost:6379` | Valid URI |
| `CORS_ALLOWED_ORIGINS` | Permitted browser origins | Server | No | `http://localhost:3000` | `http://localhost:3000` | URL string |
| `LOG_LEVEL` | Pino logging threshold | Server | No | `info` | `debug` | `debug\|info\|warn\|error` |
| `OPENAI_API_KEY` | Optional OpenAI key | Server | No | None | None | String (never blocks startup) |
| `ANTHROPIC_API_KEY` | Optional Anthropic key | Server | No | None | None | String (never blocks startup) |
| `GEMINI_API_KEY` | Optional Gemini key | Server | No | None | None | String (never blocks startup) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase admin secret | Server | No | None | None | Server-only; NEVER expose to browser |

---

## 2. Browser-Side Environment Variables (Spec §16.2)

| Variable Name | Purpose | Scope | Required? | Default | Example | Security Rule |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | NestJS API endpoint for client fetch | Browser | Yes | `http://localhost:3001` | `http://localhost:3001` | Must be a valid URL |
| `NEXT_PUBLIC_DEMO_EXECUTION_PROFILE` | Controls UI fixture badge and radar | Browser | No | `local_compose` | `hosted_fixture` | `hosted_fixture\|local_compose` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Browser | No | None | `https://xyz.supabase.co` | Public URL only |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key | Browser | No | None | `eyJ...` | Safe for client bundle |

