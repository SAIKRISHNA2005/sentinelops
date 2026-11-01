# SentinelOps — Hosted Cloud Deployment & Operations Guide

> **Author:** Sai Krishnaa (Backend & Platform Lead) & Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec Section 4, Section 28, ADR-005 (Profile H), ADR-006 (Simulated Remediation)  
> **Target Profile:** Profile H (Public Hosted Portfolio — Vercel + Render + Supabase + Upstash)  

---

## 1. Profile H Architecture Overview

In **Profile H**, SentinelOps operates as a cost-efficient, secure, public-facing portfolio application across four managed cloud platforms:

1. **Frontend Interface:** Next.js 15+ App Router deployed on **Vercel Hobby**.
2. **Backend API Service:** Non-root NestJS API container deployed on **Render Free Web Service**.
3. **Primary Datastore & Auth:** PostgreSQL 16 hosted on **Supabase Free Tier** via transaction pooler (port `6543`).
4. **Distributed Cache & Rate Limiting:** Serverless Redis on **Upstash Free Tier** via REST API.

### Binding Architectural Constraints (ADR-005 & ADR-006)
- `WORKER_ENABLED=false`: Background queue worker is disabled on free tier. Jobs are held in PostgreSQL tables and processed synchronously in fixture mode.
- `REMEDIATION_EXECUTION_MODE=simulate`: Mutating remediation actions against live infrastructure are strictly locked to simulation.
- `EVIDENCE_SOURCE_MODE=fixture`: Hosted demo uses pre-seeded sanitized evidence packages to protect private cloud resources.
- `LLM_EXTERNAL_DATA_ENABLED=false`: Untrusted runtime prompt injection defense.

---

## 2. Environment Variables & Secret Separation

| Environment Variable | Target Platform | Type | Publicly Visible? | Purpose |
|---|---|:---:|:---:|---|
| `NODE_ENV` | Render | Configuration | No | Sets production runtime mode |
| `PORT` | Render | Configuration | No | Web service listening port (`10000`) |
| `DEMO_EXECUTION_PROFILE` | Render | Configuration | No | Locks profile to `hosted_fixture` |
| `WORKER_ENABLED` | Render | Configuration | No | Set to `false` for free tier |
| `EVIDENCE_SOURCE_MODE` | Render | Configuration | No | Set to `fixture` for demo mode |
| `REMEDIATION_EXECUTION_MODE` | Render | Configuration | No | Locked to `simulate` (ADR-006) |
| `FRONTEND_URL` | Render | Configuration | No | Primary allowed browser origin |
| `CORS_ALLOWED_ORIGINS` | Render | Configuration | No | Whitelisted CORS origins |
| `DATABASE_URL` | Render | Secret | No | Supabase pooled connection string (`:6543`) |
| `SUPABASE_URL` | Render & Vercel | Configuration | Yes | Supabase project API base URL |
| `SUPABASE_ANON_KEY` | Render & Vercel | Token | Yes | Public Supabase anonymous client key |
| `SUPABASE_SERVICE_ROLE_KEY` | Render | Secret | No | Server-only administrative bypass token |
| `UPSTASH_REDIS_REST_URL` | Render | Configuration | No | Serverless Redis REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Render | Secret | No | Upstash REST authentication token |
| `INGESTION_API_TOKEN` | Render | Secret | No | 32-byte hex telemetry ingestion bearer token |
| `WEBHOOK_SIGNING_SECRET` | Render | Secret | No | 32-byte hex webhook HMAC secret |
| `GITHUB_WEBHOOK_SECRET` | Render | Secret | No | GitHub App webhook HMAC verification secret |
| `DEMO_CONTROL_TOKEN` | Render | Secret | No | Authorizes scenario trigger execution |
| `NEXT_PUBLIC_API_BASE_URL` | Vercel | Configuration | Yes | Base URL of the Render API |
| `NEXT_PUBLIC_DEMO_EXECUTION_PROFILE` | Vercel | Configuration | Yes | Sets UI badge to `hosted_fixture` |
| `NEXT_PUBLIC_DEMO_MODE` | Vercel | Configuration | Yes | Enables client synthetic disclosure badges |
| `NEXT_PUBLIC_APP_ENV` | Vercel | Configuration | Yes | Sets environment label in console UI |

> [!CAUTION]
> **Browser Visibility Rule:** Only variables with prefix `NEXT_PUBLIC_` are bundled into client-side JavaScript. Server credentials (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `UPSTASH_REDIS_REST_TOKEN`) must **never** be prefixed with `NEXT_PUBLIC_`.

---

## 3. Render Web Service Deployment (Backend API)

1. **Create Web Service:**
   - Sign in to Render Dashboard -> Select **New +** -> **Web Service**.
   - Connect repository `sentinelops`.
2. **Configure Service Details:**
   - **Name:** `sentinelops-api`
   - **Runtime:** `Docker`
   - **Dockerfile Path:** `services/api/Dockerfile`
   - **Docker Context:** `.` (Repository root)
   - **Plan:** `Free ($0/month)`
   - **Health Check Path:** `/health/liveness`
3. **Configure Environment Variables:**
   - Enter all Render variables as detailed in the matrix above.
4. **Deploy & Verify:**
   - Confirm build output finishes with: `SentinelOps API listening on port 10000`.
   - Test probe: `curl -s https://<your-render-slug>.onrender.com/health/liveness` -> `{"status":"up"}`.

---

## 4. Cold-Start Characteristics & Free-Tier Mitigations

1. **Inactivity Sleep:**
   - Render spins down free tier containers after 15 minutes without incoming traffic.
   - The first request triggers an automatic cold start taking **30 to 60 seconds**.
2. **Client-Side Graceful Degradation:**
   - The Next.js frontend is built with client-side fallback fixtures (`FALLBACK_FIXTURES`, `FALLBACK_SERVICES`, `FALLBACK_RUNBOOKS`).
   - If the Render API is cold, the UI renders instantly and displays a subtle indicator until the API health probe responds with HTTP 200.

---

## 5. Automated Verification & Smoke Testing

To verify the live deployment from any environment:

```powershell
# Using the automated smoke test script
$env:TARGET_URL = "https://sentinelops-api-ug89.onrender.com"
node scripts/test-hosted-backend-smoke.mjs
```

Or trigger the GitHub Actions workflow manually via GitHub:
- Navigate to **Actions** -> **Deploy Render Smoke Test** -> **Run workflow** -> provide target URL.

---

## 6. Emergency Rollback Procedures

If an operational anomaly or regression occurs on the live hosted environment:

1. **Stage 1: Render Dashboard Rollback (< 30 seconds):**
   - In Render Dashboard -> `sentinelops-api` -> **Events** -> select the previous successful deploy -> click **Rollback to this deploy**.
2. **Stage 2: Git Revert (Clean Source Tracking):**
   - Revert the problematic commit on local branch: `git revert <commit-sha>`.
   - Push to `main` via reviewed Pull Request.
3. **Stage 3: Database Isolation & Point-in-Time Restore:**
   - In Supabase Dashboard -> **Database** -> **Backups** -> restore to recent snapshot if schema corruption occurred.