# SentinelOps — Vercel Production Deployment Guide (Profile H)

> **Document Status:** Authoritative Deployment Manual  
> **Lead Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Backend Integration:** Sai Krishnaa (Backend & Platform Lead)  
> **Target Profile:** Profile H (Hosted Public Portfolio)  
> **Live Production URL:** `https://sentinelops-black.vercel.app`  
> **Live API Target:** `https://sentinelops-api-ug89.onrender.com`  

---

## 1. Profile H Architecture Overview

SentinelOps operates under **Profile H** for public demonstration and portfolio evaluation. This profile is engineered to run permanently within cloud free tiers ($0 expenditure) while demonstrating autonomous reliability workflows:

```
┌────────────────────────────────────────┐
│     Vercel Global Edge Network         │
│   Next.js 15+ App Router Frontend      │
│  (https://sentinelops-black.vercel.app)│
└──────────────────┬─────────────────────┘
                   │
                   │ Client HTTPS (CORS Preflight Verified)
                   ▼
┌────────────────────────────────────────┐
│          Render Web Service            │
│         NestJS Container API           │
│ (https://sentinelops-api-ug89.onrender)│
└──────────┬──────────────────┬──────────┘
           │                  │
           ▼                  ▼
┌────────────────────┐ ┌────────────────────┐
│ Supabase Postgres  │ │   Upstash Redis    │
│ Transaction Pooler │ │ Ephemeral Cache &  │
│    (Port 6543)     │ │   Rate Limiting    │
└────────────────────┘ └────────────────────┘
```

---

## 2. Vercel Project Configuration (Owner Setup)

### 2.1 Repository & Monorepo Settings
When importing the `sentinelops` repository into Vercel:

| Setting Key | Required Value | Notes |
|---|---|---|
| **Framework Preset** | `Next.js` | Automatically detects App Router features |
| **Root Directory** | `apps/web` | Ensures Vercel isolates frontend builds from API packages |
| **Build Command** | `next build` | Standard standalone Next.js compilation |
| **Output Directory** | `.next` | Automatically packaged by Next.js |
| **Install Command** | `pnpm install` | Monorepo lockfile resolution via pnpm |
| **Node.js Version** | `20.x` or `22.x` | Modern LTS runtimes |

### 2.2 Security Headers (`apps/web/vercel.json`)
The application is fortified using production HTTP security headers declared in `apps/web/vercel.json`:
- `X-Content-Type-Options: nosniff` (prevents MIME sniffing)
- `X-Frame-Options: DENY` (clickjacking defense)
- `X-XSS-Protection: 1; mode=block` (legacy XSS filtering)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`

---

## 3. Environment Variables Separation Matrix

To ensure absolute zero-secret posture in the client bundle, environment variables are strictly partitioned:

| Variable Name | Exposure | Required Value / Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | **Public** | `https://sentinelops-api-ug89.onrender.com` (Target backend API; do NOT append `/api/v1`) |
| `NEXT_PUBLIC_DEMO_EXECUTION_PROFILE` | **Public** | `hosted_fixture` (Locks runtime to Profile H fixture mode) |
| `NEXT_PUBLIC_DEMO_MODE` | **Public** | `true` (Enforces simulated-only actions and visual badges) |
| `NEXT_PUBLIC_APP_ENV` | **Public** | `production` (Activates production logging and telemetry filters) |
| `NEXT_PUBLIC_SUPABASE_URL` | **Public** | `https://lgdpaoeewtyuscowivmq.supabase.co` (Supabase project endpoint) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Public** | `<supabase-public-anon-key>` (Public anonymous client key) |

> [!CAUTION]
> **Strict Zero-Secrets Invariant:**  
> Never inject backend server secrets into Vercel project settings. The frontend console connects to Supabase strictly via the public anon key with Row-Level Security (RLS) active. All privileged service keys (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `REDIS_REST_TOKEN`, `OPENAI_API_KEY`) reside exclusively in Render.

---

## 4. Cold-Start Mitigation & Radar Radar Pulse

Because Render Free Web Services spin down after 15 minutes of inactivity, initial API requests may experience a 30–60 second cold-start delay.

The Next.js frontend handles this transparently:
1. **Radar Component:** `apps/web/components/system/ColdStartRadar.tsx` monitors API ping status.
2. **Visual Feedback:** When a latency spike (> 5,000ms) or pending probe is detected, a non-intrusive radar pulse notifies the user:
   `[RENDER FREE TIER CONTAINER WAKING UP — APPROX 45 SECONDS]`
3. **Synchronous Fixture Fallback:** Critical dashboard views load instantly from pre-seeded client fixtures while the live backend initializes.

---

## 5. Live Production Verification Workflow

To verify the live frontend deployment, run the automated smoke test script:

```powershell
# Execute live frontend smoke tests against Vercel deployment
node scripts/test-hosted-frontend-smoke.mjs
```

### Verified Checks:
1. **Root Console Probe:** `GET /` &rarr; 200 OK with compiled HTML and dark theme styling.
2. **Static Asset Integrity:** CSS and JS chunks load with immutable cache headers.
3. **Route Coverage:** `/incidents`, `/services`, `/reports`, `/runbooks`, `/jobs`, `/login` all respond 200 OK.
4. **Backend CORS Connectivity:** Frontend can successfully reach Render API at `/health/ping`.
5. **Truthful Fixture Badges:** Visual elements render `[SYNTHETIC SCENARIO]` and `[SIMULATION ONLY]` notices.

---

## 6. 3-Stage Emergency Rollback Runbook (Vercel)

If an unexpected regression occurs in the production deployment:

### Stage 1: Instant Vercel Deployment Rollback (< 5 Seconds)
1. Open the [Vercel Dashboard](https://vercel.com).
2. Navigate to `sentinelops` &rarr; **Deployments**.
3. Locate the previous known-good deployment.
4. Click the three dots `...` &rarr; **Promote to Production**.
5. Traffic instantaneously routes to the previous build across the global edge network without recompilation.

### Stage 2: Git Commit Revert
1. In your local terminal on `main`:
   ```powershell
   git revert HEAD -m "revert: rollback frontend regression to known-good state"
   git push origin main
   ```
2. GitHub Actions CI verifies all checks.
3. Vercel automatically builds and deploys the reverted commit.

### Stage 3: Client Cache Purge
1. If browser caching causes persistent stale assets, invoke Vercel's Edge Cache purge:
   - In Vercel Project Settings &rarr; **Data Cache** &rarr; click **Purge Everything**.
