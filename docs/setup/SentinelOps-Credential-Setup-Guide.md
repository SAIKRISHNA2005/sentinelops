# SentinelOps — Credential & Environment Setup Guide

> **Document Status:** Authoritative Setup Guide  
> **Traceability:** Spec §16, §24; Phases 00–19 Prompts; ADR-001–006  
> **Target Audience:** Human Engineer / Repository Owner  
> **Security Classification:** Public Reference Guide (Contains Zero Real Secrets)  
> **Last Updated:** 2026-10-29  

---

## 1. Introduction & Universal Security Invariants

This guide provides step-by-step instructions for obtaining, configuring, and verifying all environment variables and cloud credentials across **SentinelOps Phases 00 through 19**.

### Universal Secret-Handling Rules (Spec §24)
1. **Zero Secrets in Repository:** Never commit `.env`, `.env.local`, `.env.production`, private keys (`*.pem`), or credentials to Git. Both root `.env.example` and `apps/web/.env.example` are documentation templates with safe placeholders.
2. **Copy Once:** When generating or copying a key from a provider dashboard, paste it directly into your local git-ignored `.env` file or password manager. Never paste keys into chat windows, commit messages, screenshots, or issue trackers.
3. **Password Manager as Source of Truth:** Store production credentials in an encrypted vault (e.g., Bitwarden, 1Password, KeePassXC).
4. **Standardized Key Naming:** Name every cloud credential using the convention:  
   `sentinelops-<purpose>-<environment>`  
   *(e.g., `sentinelops-llm-local`, `sentinelops-llm-prod`, `sentinelops-db-dev`, `sentinelops-db-prod`)*.
5. **Browser Visibility Boundary:** Only variables prefixed with `NEXT_PUBLIC_` reach the browser bundle. Never place server secrets, database passwords, or service role keys behind `NEXT_PUBLIC_`.
6. **Deterministic Startup Safety:** Missing optional provider keys (OpenRouter, Groq, Upstash, Supabase) must **never** prevent application startup. The platform defaults to deterministic offline diagnostics.

---

## 2. Phase-Wise Master Credential Checklist (Phases 00–19)

Use this table to understand **when** each credential is first required. Prepare variable placeholders in your templates now, but obtain real external credentials only at the designated phase.

| Phase | Credential / Variable Name | Provider / Source | Mandatory or Optional | Local `.env` | `apps/web/.env.local` | Hosted Dashboard | Purpose & Milestone |
|---|---|---|:---:|:---:|:---:|:---:|---|
| **00** | `PORT`, `NODE_ENV`, `LOG_LEVEL` | Local System | Mandatory | Yes | No | Render / Local | Core API server port and logging threshold |
| **00** | `NEXT_PUBLIC_API_BASE_URL` | Local / Render | Mandatory | No | Yes | Vercel | Frontend API client base URL |
| **00** | `NEXT_PUBLIC_DEMO_EXECUTION_PROFILE` | Local / Hosted | Mandatory | No | Yes | Vercel | UI profile badge (`local_compose` vs `hosted_fixture`) |
| **00** | `NEXT_PUBLIC_DEMO_MODE` | Local / Hosted | Optional | No | Yes | Vercel | Cosmetic UI indicator controls |
| **00** | `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` | Local / Vercel | Mandatory | Yes | No | Render | CORS security allowlist for browser requests |
| **01** | `REMEDIATION_EXECUTION_MODE` | Contract Invariant | Mandatory | Yes | No | Render | Safety lock: locked to `simulate` (ADR-006) |
| **01** | `EVIDENCE_SOURCE_MODE` | Contract Invariant | Mandatory | Yes | No | Render | `local_telemetry` (L) or `fixture` (H) |
| **02** | `DATABASE_URL` (Local Postgres) | Docker Compose | Mandatory (L) | Yes | No | No | Local PostgreSQL connection string (ADR-001) |
| **03** | `REDIS_URL`, `REDIS_MODE=local` | Docker Compose | Mandatory (L) | Yes | No | No | Local Redis cache connection string (ADR-003) |
| **03** | `WORKER_ENABLED=true` | Contract Invariant | Mandatory (L) | Yes | No | Render (`false`) | Enables PostgreSQL durable queue worker |
| **04** | `ALLOW_DB_TARGET` | Database Runner | Mandatory | Yes | No | No | Target host allowlist guard for `seed.ts` |
| **04** | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Supabase Dev | Optional (L) / Mand. (H) | Yes | Yes | Render / Vercel | Hosted Supabase project URL and anon key |
| **04** | `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dev | Optional (L) / Mand. (H) | Yes | No | Render | Server-only admin secret bypassing RLS |
| **04** | `SUPABASE_DATABASE_URL` (Pooled) | Supabase Dev | Optional (L) / Mand. (H) | Yes | No | Render | Transaction pooler connection string (port 6543) |
| **04** | `SUPABASE_DIRECT_URL` (Session) | Supabase Dev | Optional (L) / Mand. (H) | Yes | No | Render | Direct database connection string for migrations |
| **06** | `INGESTION_API_TOKEN` / `INGESTION_TOKEN` | Local PowerShell | Mandatory | Yes | No | Render | Shared token for OTLP/telemetry log streaming |
| **06** | `WEBHOOK_SIGNING_SECRET` | Local PowerShell | Mandatory | Yes | No | Render | Secret for signing alert/deployment webhooks |
| **06** | `GITHUB_WEBHOOK_SECRET` | GitHub App | Mandatory | Yes | No | Render | HMAC SHA-256 secret for `X-Hub-Signature-256` |
| **06** | `DEMO_CONTROL_TOKEN` | Local PowerShell | Mandatory | Yes | No | Render | Bearer token for demo service `/control/*` |
| **06** | `DEMO_CONTROL_BASE_URL_*` | Local / Compose | Mandatory | Yes | No | No | Synthetic microservice base URLs |
| **08** | `LLM_EXTERNAL_DATA_ENABLED` | Safety Switch | Mandatory | Yes | No | Render | Circuit breaker: `false` locks to deterministic mode |
| **08** | `LLM_PRIMARY_PROVIDER` | Router Config | Mandatory | Yes | No | Render | `deterministic` default; `openrouter` when active |
| **08** | `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | OpenRouter | Optional (starts deterministic) | Yes | No | Render | Primary LLM provider key and model slug |
| **08** | `GROQ_API_KEY`, `GROQ_MODEL` | Groq Console | Optional | Yes | No | Render | Fast inference fallback key and model slug |
| **08** | `GEMINI_API_KEY`, `GEMINI_MODEL` | Google AI Studio | Optional | Yes | No | Render | Alternative LLM fallback key and model slug |
| **08** | `NVIDIA_NIM_API_KEY`, `NVIDIA_NIM_MODEL` | NVIDIA NIM | Optional | Yes | No | Render | Alternative LLM fallback key and model slug |
| **08** | `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Local Ollama CLI | Optional | Yes | No | No | Local offline open-source model endpoint |
| **12** | `UPSTASH_REDIS_REST_URL`, `_TOKEN` | Upstash Console | Mand. for H (Phase 15) | Yes | No | Render | Serverless Redis REST cache for hosted Profile H |
| **14** | GitHub Actions Secrets (`SUPABASE_*`, etc.) | GitHub Repository | Mandatory (CI) | No | No | GitHub Secrets | Automated CI test and Docker build pipeline |
| **15** | Render Web Service Environment | Render Dashboard | Mandatory (H) | No | No | Render | Public backend deployment settings (Profile H) |
| **15** | Vercel Project Environment | Vercel Dashboard | Mandatory (H) | No | No | Vercel | Public frontend deployment settings (Profile H) |
| **16** | `AWS_REGION`, `EC2_INSTANCE_ID` | AWS Console | Optional (Profile E) | Yes | No | AWS EC2 / SSM | Optional time-boxed EC2 proof instance |

---

## 3. PowerShell Local Internal Secret Generation (Zero Cloud Account Needed)

Before setting up external accounts, you can generate all internal application secrets locally on Windows. These require **no cloud accounts, no credit cards, and no external requests**.

Run the following commands in your local **PowerShell terminal**:

```powershell
# Function to generate a cryptographically secure 32-byte (256-bit) hex token
function New-SentinelToken {
    $bytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    return [BitConverter]::ToString($bytes).Replace("-","").ToLower()
}

Write-Host "`n=== SentinelOps Local Secret Generation ===" -ForegroundColor Cyan
Write-Host "INGESTION_API_TOKEN   = $(New-SentinelToken)"
Write-Host "WEBHOOK_SIGNING_SECRET= $(New-SentinelToken)"
Write-Host "GITHUB_WEBHOOK_SECRET = $(New-SentinelToken)"
Write-Host "DEMO_CONTROL_TOKEN    = $(New-SentinelToken)"
Write-Host "==========================================`n" -ForegroundColor Cyan
```

Copy each generated string directly into your local `.env` file for:
- `INGESTION_API_TOKEN` (and alias `INGESTION_TOKEN`)
- `WEBHOOK_SIGNING_SECRET`
- `GITHUB_WEBHOOK_SECRET`
- `DEMO_CONTROL_TOKEN`

---

## 4. Provider-by-Provider Step-by-Step Setup Guides

---

### 4.1 Supabase (PostgreSQL Database & Authentication)

- **First Needed:** Phase 04 (local/dev testing) and Phase 15 (hosted public demo).
- **Mandatory or Optional:** Optional in Profile L (which uses local Docker Compose Postgres); **Mandatory** for hosted Profile H.
- **Recommended Project Names:**
  - Development / Test: `sentinelops-dev`
  - Production Public Demo: `sentinelops-prod-demo` *(Always use separate projects for dev and prod)*.
- **Official Website:** [https://supabase.com](https://supabase.com)
- **Dashboard URL:** [https://app.supabase.com](https://app.supabase.com)

#### Step-by-Step Dashboard Navigation
1. Sign in to Supabase and click **"New Project"**.
2. Select your Organization.
3. Enter Project Name: `sentinelops-dev` (or `sentinelops-prod-demo`).
4. Generate a strong Database Password (click **"Generate a password"**) and **save it in your password manager immediately**.
5. Select Region: choose a region close to your Render service (e.g., `us-east-1` AWS North Virginia or `eu-central-1` Frankfurt).
6. Select Pricing Plan: **Free Plan ($0/month)**. Click **"Create new project"** (takes ~2 minutes to provision).
7. **Obtain API Keys:**
   - In the left sidebar, navigate to **Project Settings** (gear icon) -> **API**.
   - Under **Project URL**, copy the URL (`https://<project-ref>.supabase.co`) -> `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL`.
   - Under **Project API keys**:
     - Copy `anon` / `public` (starts with `eyJ...`) -> `SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
     - Copy `service_role` / `secret` (starts with `eyJ...`) -> `SUPABASE_SERVICE_ROLE_KEY`. *(Server-only; NEVER expose to frontend)*.
8. **Obtain Connection Strings:**
   - Navigate to **Project Settings** -> **Database**.
   - Scroll down to **Connection string**:
     - Select **URI** tab.
     - Select **Mode: Transaction** (port `6543`) -> Copy string, replace `[YOUR-PASSWORD]` with your saved database password -> `SUPABASE_DATABASE_URL`.
     - Select **Mode: Session** (port `5432`) -> Copy string, replace `[YOUR-PASSWORD]` -> `SUPABASE_DIRECT_URL`.
9. **Configure Authentication Redirects (for Phase 15):**
   - In the left sidebar, navigate to **Authentication** -> **URL Configuration**.
   - Set **Site URL** to your frontend URL (`http://localhost:3000` locally, or `https://sentinelops.vercel.app` in production).
   - Under **Redirect URLs**, add `http://localhost:3000/**` and `https://sentinelops.vercel.app/**`.

#### Verification & Free-Tier Limitations
- **Verification:** Run `pnpm --filter @sentinelops/api test` or inspect connection with `node -e "const { Client } = require('pg'); ..."`
- **Free-Tier Limits:**
  - Max 2 active free projects per organization.
  - 500 MB database storage limit.
  - **Inactivity Pausing:** Free projects pause after 7 consecutive days of inactivity. You can unpause them via the Supabase dashboard in ~2 minutes.
  - 50,000 monthly active users (MAU) included.

---

### 4.2 Upstash (Serverless Redis Caching & Rate Limiting)

- **First Needed:** Phase 12 / Phase 15.
- **Mandatory or Optional:** Optional in Profile L (uses Docker Compose Redis container); **Mandatory** for hosted Profile H on Render Free.
- **Recommended Database Name:** `sentinelops-redis-prod`
- **Official Website:** [https://upstash.com](https://upstash.com)
- **Dashboard URL:** [https://console.upstash.com](https://console.upstash.com)

#### Step-by-Step Dashboard Navigation
1. Sign in to Upstash and navigate to the **Redis** tab.
2. Click **"Create Database"**.
3. Enter Name: `sentinelops-redis-prod`.
4. Select Region: choose a region co-located with your Render service (e.g., `us-east-1` AWS Virginia).
5. Ensure **TLS (SSL) Enabled** is checked.
6. Select **Eviction: Enabled** (volatile-lru) so old cache items are evicted rather than overflowing.
7. Click **"Create"**.
8. **Obtain REST API Credentials:**
   - On the database details page, scroll down to the **"REST API"** section.
   - Click the **".env"** tab.
   - Copy `UPSTASH_REDIS_REST_URL` (`https://<endpoint>.upstash.io`).
   - Copy `UPSTASH_REDIS_REST_TOKEN` (bearer token).
9. **Obtain Standard Redis URI (Optional):**
   - Under the **"Connect"** section, select **ioredis** or **redis-cli** to view `REDIS_URL` (`rediss://default:<password>@<endpoint>:6379`).

#### Verification & Free-Tier Limitations
- **Verification (PowerShell):**
  ```powershell
  Invoke-RestMethod -Uri "$UPSTASH_REDIS_REST_URL/ping" -Headers @{ Authorization = "Bearer $UPSTASH_REDIS_REST_TOKEN" }
  # Expected response: {"result":"PONG"}
  ```
- **Free-Tier Limits:**
  - 10,000 requests per day ($0 free tier).
  - 256 MB max data storage.
  - Upstash REST protocol has no concurrent connection limits, making it ideal for serverless web applications.

---

### 4.3 AI / LLM Providers (Investigation Engine)

- **First Needed:** Phase 08 (AI Provider Layer).
- **Mandatory or Optional:** **Deferrable / Optional**. The application is designed to boot and pass all test suites in deterministic diagnostics mode (`LLM_PRIMARY_PROVIDER=deterministic`, `LLM_EXTERNAL_DATA_ENABLED=false`) with zero external API keys.

#### A. OpenRouter (Suggested Primary Provider)
*One API key grants access to Claude 3.5 Sonnet, Llama 3.3 70B, and OpenAI models.*
- **Official Website:** [https://openrouter.ai](https://openrouter.ai)
- **Dashboard URL:** [https://openrouter.ai/settings/keys](https://openrouter.ai/settings/keys)
- **Step-by-Step Navigation:**
  1. Sign in to OpenRouter.
  2. In Settings, select **"Keys"**.
  3. Click **"Create Key"**.
  4. Key Name: `sentinelops-llm-local` (or `sentinelops-llm-prod`).
  5. Set a Credit Limit (e.g., $1.00 – $5.00 limit) to prevent unexpected overages.
  6. Copy key (`sk-or-v1-...`) -> `OPENROUTER_API_KEY`.
  7. Set `OPENROUTER_MODEL=anthropic/claude-3.5-sonnet` (or `meta-llama/llama-3.3-70b-instruct`).

#### B. Groq (High-Speed Inference Fallback)
*Provides extremely fast free inference for open-weight models.*
- **Official Website:** [https://groq.com](https://groq.com)
- **Dashboard URL:** [https://console.groq.com/keys](https://console.groq.com/keys)
- **Step-by-Step Navigation:**
  1. Sign in to Groq Console.
  2. In the left navigation, select **"API Keys"**.
  3. Click **"Create API Key"**.
  4. Name: `sentinelops-groq-local`.
  5. Copy key (`gsk_...`) -> `GROQ_API_KEY`.
  6. Set `GROQ_MODEL=llama-3.3-70b-versatile`.
- **Free Limits:** 30 requests/minute, 14,400 requests/day on free tier.

#### C. Google Gemini API (Alternative Fallback)
- **Official Website:** [https://ai.google.dev](https://ai.google.dev)
- **Dashboard URL:** [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
- **Step-by-Step Navigation:**
  1. Sign in to Google AI Studio.
  2. Click **"Get API key"** / **"Create API key"**.
  3. Select your Google Cloud Project.
  4. Copy key -> `GEMINI_API_KEY`.
  5. Set `GEMINI_MODEL=gemini-1.5-flash`.
- **Free Limits:** 15 RPM, 1,500 requests/day on Gemini 1.5 Flash.

#### D. Local Ollama (Zero Cost / Offline Fallback)
- **Official Website:** [https://ollama.com](https://ollama.com)
- **Setup:**
  1. Download and run Ollama locally on Windows.
  2. Terminal command: `ollama run llama3.2:3b`
  3. In `.env`: `OLLAMA_BASE_URL=http://localhost:11434`, `OLLAMA_MODEL=llama3.2:3b`.

---

### 4.4 GitHub App & Webhook Integration

- **First Needed:** Phase 06 (backend webhook signature & delivery controller) and Phase 14/15.
- **Mandatory or Optional:** Local test suites use mocked HMAC signatures. Real GitHub App creation is required only if you wish to receive live GitHub push/release events.
- **Official Website:** [https://github.com](https://github.com)

#### Step-by-Step Navigation
1. On GitHub, navigate to your profile -> **Settings** -> **Developer settings** (bottom left).
2. Select **GitHub Apps** -> click **"New GitHub App"**.
3. **App Details:**
   - GitHub App name: `sentinelops-webhook-<your-username>`
   - Homepage URL: `https://github.com/<your-username>/sentinelops`
4. **Webhook Configuration:**
   - Check **"Active"**.
   - **Webhook URL:**
     - For local development: Use a tunnel URL (e.g., Smee.io or ngrok: `https://smee.io/your-id` or `https://xyz.ngrok-free.app/api/v1/webhooks/github`).
     - For hosted Render (Phase 15): `https://<render-service>.onrender.com/api/v1/webhooks/github`.
   - **Webhook Secret:** Paste your generated `GITHUB_WEBHOOK_SECRET` string.
5. **Permissions (Repository Permissions):**
   - **Contents:** Read-only (to correlate commit SHAs)
   - **Deployments:** Read-only (to track deployment change events)
   - **Pull requests:** Read-only
6. **Subscribe to Events:**
   - Check `Push`, `Workflow run`, `Deployment status`, `Release`.
7. Click **"Create GitHub App"**.
8. Under **"Install App"** in the sidebar, install the app on your `sentinelops` repository.

---

### 4.5 Render (Backend API Hosting — Profile H)

- **First Needed:** Phase 15 (Public Deployment).
- **Mandatory or Optional:** Mandatory for hosted public portfolio (Profile H).
- **Official Website:** [https://render.com](https://render.com)
- **Dashboard URL:** [https://dashboard.render.com](https://dashboard.render.com)

#### Step-by-Step Navigation
1. Sign in to Render and click **"New +"** -> **"Web Service"**.
2. Connect your GitHub repository `sentinelops`.
3. **Service Details:**
   - Name: `sentinelops-api`
   - Region: Choose closest to your Supabase project (e.g., Oregon or Frankfurt).
   - Branch: `main`
   - Runtime: **Docker**
   - Dockerfile Path: `services/api/Dockerfile`
   - Docker Context: `.`
   - Instance Type: **Free** ($0/month)
4. **Health Check Path:**
   - Expand Advanced Settings -> **Health Check Path**: `/health/liveness`
5. **Environment Variables (configure in Render Dashboard):**
   ```text
   NODE_ENV=production
   PORT=10000
   DEMO_EXECUTION_PROFILE=hosted_fixture
   WORKER_ENABLED=false
   EVIDENCE_SOURCE_MODE=fixture
   REMEDIATION_EXECUTION_MODE=simulate
   LLM_EXTERNAL_DATA_ENABLED=false
   LLM_PRIMARY_PROVIDER=deterministic
   FRONTEND_URL=https://sentinelops.vercel.app
   CORS_ALLOWED_ORIGINS=https://sentinelops.vercel.app
   DATABASE_URL=<Supabase Pooled Connection String (port 6543)>
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_ANON_KEY=<Supabase Anon Key>
   SUPABASE_SERVICE_ROLE_KEY=<Supabase Service Role Key>
   UPSTASH_REDIS_REST_URL=<Upstash REST URL>
   UPSTASH_REDIS_REST_TOKEN=<Upstash REST Token>
   INGESTION_API_TOKEN=<Generated 32-byte hex token>
   WEBHOOK_SIGNING_SECRET=<Generated 32-byte hex secret>
   GITHUB_WEBHOOK_SECRET=<Generated 32-byte hex secret>
   DEMO_CONTROL_TOKEN=<Generated 32-byte hex token>
   ```
6. Click **"Create Web Service"**.

#### Free-Tier Behavior & Cautions
- Render Free web services spin down (sleep) after 15 minutes of idle traffic.
- Initial cold-start takes ~50 seconds (handled gracefully by frontend `ColdStartRadar` component).
- 750 free instance hours per month.

---

### 4.6 Vercel (Frontend Next.js Hosting — Profile H)

- **First Needed:** Phase 15 (Public Deployment).
- **Mandatory or Optional:** Mandatory for hosted public portfolio (Profile H).
- **Official Website:** [https://vercel.com](https://vercel.com)
- **Dashboard URL:** [https://vercel.com/dashboard](https://vercel.com/dashboard)

#### Step-by-Step Navigation
1. Sign in to Vercel and click **"Add New..."** -> **"Project"**.
2. Import your GitHub repository `sentinelops`.
3. **Project Configuration:**
   - Project Name: `sentinelops`
   - Framework Preset: **Next.js**
   - **Root Directory:** Click Edit -> select `apps/web`.
   - **Important:** Ensure **"Include source files outside of the Root Directory"** is checked.
   - Build Command: `pnpm --filter @sentinelops/web build`
   - Install Command: `pnpm install`
4. **Environment Variables (configure in Vercel Project Settings):**
   ```text
   NEXT_PUBLIC_API_BASE_URL=https://sentinelops-api.onrender.com/api/v1
   NEXT_PUBLIC_DEMO_EXECUTION_PROFILE=hosted_fixture
   NEXT_PUBLIC_DEMO_MODE=true
   NEXT_PUBLIC_APP_ENV=production
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<Supabase Anon Key>
   ```
5. Click **"Deploy"**.

---

### 4.7 GitHub Actions Secrets (CI/CD Pipeline)

- **First Needed:** Phase 14 (CI & Release).
- **Navigation:** Repository -> **Settings** -> **Secrets and variables** -> **Actions**.

#### Repository Secrets to Add:
- `INGESTION_API_TOKEN`: 32-byte hex token for telemetry tests.
- `WEBHOOK_SIGNING_SECRET`: 32-byte hex secret for webhook test payloads.
- `GITHUB_WEBHOOK_SECRET`: 32-byte hex secret for HMAC test verification.
- `SUPABASE_DATABASE_URL`: Connection string to test database (or let CI use local Postgres service container).

#### Repository Variables to Add:
- `NODE_ENV`: `test`
- `DEMO_EXECUTION_PROFILE`: `local_compose`
- `REMEDIATION_EXECUTION_MODE`: `simulate`

---

### 4.8 AWS (Optional EC2 Profile E)

- **First Needed:** Phase 16 (Optional EC2 Proof).
- **Mandatory or Optional:** **100% Optional**. Phase 16 can be truthfully marked `NOT RUN` if an AWS account is unavailable.
- **Official Website:** [https://aws.amazon.com](https://aws.amazon.com)
- **Safety Hardening:**
  1. Set up **AWS Budgets** with a $0 or $5 alarm threshold to prevent bill surprises.
  2. Enable MFA on the root account.
  3. Create an IAM User with least-privilege EC2 permissions (never use root access keys).
  4. Instance type: `t2.micro` or `t3.micro` (eligible under AWS 12-month free tier).
  5. Immediate Teardown Policy: Always run `docker compose down` and terminate the EC2 instance immediately after recording proof.

---

## 5. Password Manager Key Inventory Template

Copy this markdown table into your password manager secure note:

```markdown
### SentinelOps Password Manager Inventory

| Resource / Provider | Account Email | Key / Secret Name | Stored Value / Password | Verified Date |
|---|---|---|---|---|
| Supabase (Dev) | engineer@sentinelops.test | Database Password | ******************** | 2026-10-29 |
| Supabase (Dev) | engineer@sentinelops.test | SUPABASE_ANON_KEY | eyJ... | 2026-10-29 |
| Supabase (Dev) | engineer@sentinelops.test | SUPABASE_SERVICE_ROLE_KEY | eyJ... | 2026-10-29 |
| Supabase (Prod) | engineer@sentinelops.test | SUPABASE_DATABASE_URL | postgres://...:6543/postgres | 2026-10-29 |
| Upstash Redis | engineer@sentinelops.test | UPSTASH_REDIS_REST_TOKEN | ******************** | 2026-10-29 |
| OpenRouter | engineer@sentinelops.test | OPENROUTER_API_KEY | sk-or-v1-... | 2026-10-29 |
| Groq | engineer@sentinelops.test | GROQ_API_KEY | gsk_... | 2026-10-29 |
| Local Internal | N/A | INGESTION_API_TOKEN | [32-byte hex] | 2026-10-29 |
| Local Internal | N/A | WEBHOOK_SIGNING_SECRET | [32-byte hex] | 2026-10-29 |
| Local Internal | N/A | GITHUB_WEBHOOK_SECRET | [32-byte hex] | 2026-10-29 |
| Local Internal | N/A | DEMO_CONTROL_TOKEN | [32-byte hex] | 2026-10-29 |
```

---

## 6. Emergency Incident Response & Secret Leak Runbook

If any real API key, private key, or password is ever committed to Git, pasted into a public chat, or exposed in a recording:

1. **Immediate Invalidation (Within 5 Minutes):**
   - Log into the provider dashboard immediately (Supabase, OpenRouter, Groq, Upstash).
   - Revoke or delete the compromised key.
   - Generate a replacement key with a new name suffix (e.g., `sentinelops-llm-prod-v2`).
2. **Rotate Application Secrets:**
   - Update your local `.env` and hosted provider dashboards (Render, Vercel, GitHub Actions).
   - Trigger a redeploy on Render and Vercel.
3. **Purge Git History (If Committed):**
   - Use `git-filter-repo` or BFG Repo-Cleaner to completely expunge the commit from git history.
   - Push force to remote: `git push origin --force --all`.
4. **Audit Provider Usage:**
   - Review provider access logs and usage billing graphs to verify no unauthorized requests occurred prior to revocation.

