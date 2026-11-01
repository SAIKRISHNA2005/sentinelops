# Team Handoff: Hosted Cloud Deployment & Backend Smoke Verification

> **From:** Sai Krishnaa (Backend & Platform Lead)  
> **To:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec Section 4, Section 28, ADR-005 (Profile H), ADR-006 (Simulated Remediation)  
> **Status:** READY FOR FRONTEND INTEGRATION & VERIFICATION  

---

## 1. Executive Summary

This handoff packages the completed backend deliverables for **Profile H (Hosted Public Portfolio)**. The containerized NestJS API has been deployed to Render Free Tier and verified healthy, backed by Supabase PostgreSQL (transaction pooler) and Upstash Redis.

All endpoints have been tested live via automated smoke runners and unit test suites. Shylesh Kumar can now proceed with owner-run Vercel deployment verification, hosted Playwright journeys, and Video A walkthrough recording.

---

## 2. Live Cloud Endpoints & Status

| Service Component | Live Hosted Endpoint | Verified Status | Notes |
|---|---|:---:|---|
| **Render API Liveness** | `https://sentinelops-api-ug89.onrender.com/health/liveness` | **HTTP 200** | Returns `{"status":"up"}` |
| **Render API Ping** | `https://sentinelops-api-ug89.onrender.com/health/ping` | **HTTP 200** | Confirms `profile: "hosted_fixture"` |
| **Services Catalog API** | `https://sentinelops-api-ug89.onrender.com/api/v1/services` | **HTTP 200** | Returns 3 monitored services |
| **Incidents API** | `https://sentinelops-api-ug89.onrender.com/api/v1/incidents` | **HTTP 200** | Returns active incident records |
| **CORS Preflight** | `OPTIONS https://sentinelops-api-ug89.onrender.com/api/v1/services` | **HTTP 204** | Whitelists `https://sentinelops-black.vercel.app` |

---

## 3. Deliverables Authored by Sai Krishnaa

1. **Render Infrastructure Blueprint & Documentation:**
   - [`infra/render/render.yaml`](../../infra/render/render.yaml): Declarative Render Web Service configuration.
   - [`infra/render/README.md`](../../infra/render/README.md): Comprehensive guide covering Docker build context, health checks, resource limits (512 MB RAM), and cold-start mitigations.
2. **Automated Smoke Test Runner:**
   - [`scripts/test-hosted-backend-smoke.mjs`](../../scripts/test-hosted-backend-smoke.mjs): Live HTTP verification script testing 6 distinct health, data, CORS, and RBAC probes.
3. **Workflow Integration:**
   - [`.github/workflows/deploy-render-smoke.yml`](../../.github/workflows/deploy-render-smoke.yml): Updated to target the production demo URL by default and execute the automated smoke suite.
4. **Authoritative Deployment & Demo Documentation:**
   - [`docs/deployment.md`](../deployment.md): Complete Profile H deployment guide, public vs secret environment matrix, and 3-stage emergency rollback runbook.
   - [`docs/public-demo.md`](../public-demo.md): Public demo visitor guide distinguishing live features from simulated remediation.
5. **Automated Verification Test Suite:**
   - [`tests/hosted-deployment-verification.test.mjs`](../../tests/hosted-deployment-verification.test.mjs): 10 tests across 6 suites asserting Profile H invariants, container specs, Supabase pooler conventions, smoke script execution, RBAC boundaries, and zero secret leaks.
6. **Repository Hygiene Extension:**
   - Extended [`.gitignore`](../../.gitignore) with Section 16 to ignore `.vercel/`, `.render/`, `smoke-output/`, `*.deploy.local.*`, and `*.smoke.local.json`.

---

## 4. Frontend Configuration & Contract Requirements (For Shylesh Kumar)

When configuring Vercel project settings:

```text
NEXT_PUBLIC_API_BASE_URL=https://sentinelops-api-ug89.onrender.com
NEXT_PUBLIC_DEMO_EXECUTION_PROFILE=hosted_fixture
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_APP_ENV=production
NEXT_PUBLIC_SUPABASE_URL=https://lgdpaoeewtyuscowivmq.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<public-anon-key>
```

> [!IMPORTANT]
> **API Base URL Notice:** Do **not** include `/api/v1` in `NEXT_PUBLIC_API_BASE_URL`. The frontend `ApiClient` dynamically appends `/api/v1/*` paths.

---

## 5. Verification Commands for Teammate Review

```powershell
# Run backend hosted smoke tests against live Render API
node scripts/test-hosted-backend-smoke.mjs

# Run hosted deployment unit verification suite
node --test tests/hosted-deployment-verification.test.mjs

# Run full monorepo test baseline
node --test tests/*.test.mjs
```

---

## 6. Frontend Deliverables Authored by Shylesh Kumar

1. **Vercel Production Configuration & Security Headers:**
   - [`apps/web/vercel.json`](../../apps/web/vercel.json): Declared `"framework": "nextjs"`, `cleanUrls`, and comprehensive HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`).
2. **Authoritative Vercel Deployment Guide:**
   - [`docs/vercel-deployment.md`](../vercel-deployment.md): Complete owner deployment guide covering `apps/web` root directory isolation, environment variables separation matrix, cold-start mitigation, and 3-stage instant rollback runbook.
3. **Automated Hosted Frontend Smoke Test Runner:**
   - [`scripts/test-hosted-frontend-smoke.mjs`](../../scripts/test-hosted-frontend-smoke.mjs): Standalone smoke runner executing 6 diagnostic checks against live Vercel frontend (`https://sentinelops-black.vercel.app`) and live Render backend.
   - **Verification Result:** **6 / 6 probes passed** in 1.7 seconds.
4. **Video A Walkthrough Recording Script & Storyboard:**
   - [`docs/video-a-walkthrough.md`](../video-a-walkthrough.md): Comprehensive 8-scene director's recording script with exact timestamps (00:00 to 14:15), narrator cues, exact-SHA inspection demo, and simulated-only safety boundary verification.
5. **Dedicated Automated Verification Test Suite:**
   - [`tests/hosted-frontend-and-walkthrough-verification.test.mjs`](../../tests/hosted-frontend-and-walkthrough-verification.test.mjs): 7 tests across 5 suites asserting Vercel configuration, smoke runner mechanics, Video A specifications, UI safety guardrails (`ActionGateButton`, `ColdStartRadar`), and zero secret leaks.
   - **Verification Result:** **7 / 7 passed** cleanly.

---

## 7. Joint Live Production Verification Ledger

| Check / Probe | Target Endpoint | Result | Verified Details |
|---|---|:---:|---|
| **Frontend Root Console** | `https://sentinelops-black.vercel.app/` | **HTTP 200** | Next.js 15+ App Router, dark theme tokens |
| **Frontend Route Coverage** | `/incidents`, `/services`, `/reports`, `/runbooks`, `/jobs`, `/login` | **HTTP 200** | All 6 console routes respond cleanly |
| **Backend API Health** | `https://sentinelops-api-ug89.onrender.com/health/ping` | **HTTP 200** | Confirms `profile: "hosted_fixture"`, `worker: false` |
| **Cross-Origin CORS** | `OPTIONS https://sentinelops-api-ug89.onrender.com/api/v1/services` | **HTTP 204** | Allowed origin matches Vercel frontend |
| **Security Headers** | `GET https://sentinelops-black.vercel.app/` | **PASS** | `X-Frame-Options: DENY`, `nosniff`, `HSTS` active |
| **Synthetic Fixture Badging** | Console UI & Header | **PASS** | `[SYNTHETIC SCENARIO]` and `[SIMULATION ONLY]` rendered |
| **Monorepo Test Suite** | `node --test tests/*.test.mjs` | **526 / 526 PASS** | 204 suites passed with 0 failures |

---

## 8. Joint Acceptance Sign-Off

- **Sai Krishnaa (Backend & Platform Lead):** Verified Render Docker Web Service deployment, Supabase transaction pooler configuration, Upstash Redis caching, and backend smoke suite.
- **Shylesh Kumar (Frontend & Product Lead):** Verified Vercel frontend deployment, security headers, live frontend smoke suite, Video A walkthrough script, and joint integration.
- **Status:** **MILESTONE VERIFIED & COMPLETED** (Profile H live and ready for portfolio presentation).






