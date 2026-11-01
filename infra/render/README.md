# SentinelOps — Render Web Service Infrastructure Guide

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec Section 4, Section 28, ADR-005 (Profile H Architecture)  
> **Service Name:** `sentinelops-api`  
> **Runtime:** Docker (`services/api/Dockerfile`)  

---

## 1. Overview

In **Profile H (Hosted Public Portfolio)**, the SentinelOps API runs as a standalone, non-root Linux container on the **Render Free Tier Web Service**. 

PostgreSQL and Supabase Auth provide authoritative data storage, while Upstash Redis provides distributed rate limiting. Under the Profile H contract, the background worker is disabled (`WORKER_ENABLED=false`), and all operations run as bounded, synchronous fixture workflows with deterministic fallbacks.

---

## 2. Service Specifications

| Parameter | Configuration | Notes |
|---|---|---|
| **Service Type** | Web Service | Public HTTPS endpoint |
| **Runtime Environment** | Docker | Multi-stage `node:24-alpine` |
| **Dockerfile Path** | `services/api/Dockerfile` | Root build context |
| **Docker Context** | `.` (Repository Root) | Copies required workspace packages |
| **Default Port** | `10000` | Injected via `PORT` env var |
| **Health Check Path** | `/health/liveness` | Evaluated every 15s |
| **Instance Type** | Free ($0/month) | 512 MB RAM, 0.1 CPU core |
| **Region** | Frankfurt (eu-central) / Oregon | Selected adjacent to Supabase pooler |

---

## 3. Container Lifecycle & Health Probes

The container declares standard Kubernetes-style health endpoints:

1. **Liveness Probe (`GET /health/liveness`):**
   - Returns `{ "status": "up", "timestamp": "..." }` with HTTP 200.
   - Render uses this path to determine if the container is running.
2. **Readiness Probe (`GET /health/readiness`):**
   - Assesses database pool connectivity and Redis ping status.
   - Gracefully reports degraded mode if auxiliary caching services are warming up.
3. **Ping Probe (`GET /health/ping`):**
   - Returns `{ "status": "pong", "profile": "hosted_fixture" }` with HTTP 200.

---

## 4. Free-Tier Constraints & Cold-Start Behavior

1. **15-Minute Idling Sleep:**
   - Render automatically suspends free web services after 15 minutes of inactivity.
   - The first incoming request triggers a spin-up container start requiring **30 to 60 seconds**.
2. **Frontend Graceful Handling:**
   - The Next.js frontend (`apps/web`) detects initial network latency and serves instant synthetic fixtures from client-side caches while the backend warms up.
3. **No Background Worker:**
   - Free Render services do not support background worker processes without HTTP listeners. Background jobs are kept in transactional database tables and processed synchronously in fixture mode.

---

## 5. Environment Variables Reference

| Variable | Recommended Production Value | Description |
|---|---|---|
| `NODE_ENV` | `production` | Enforces production runtime optimizations |
| `PORT` | `10000` | Web server listening port |
| `DEMO_EXECUTION_PROFILE` | `hosted_fixture` | Locks profile to Profile H |
| `WORKER_ENABLED` | `false` | Disables background queue polling thread |
| `EVIDENCE_SOURCE_MODE` | `fixture` | Serves sanitized evidence packages |
| `REMEDIATION_EXECUTION_MODE` | `simulate` | Architectural safety lock (ADR-006) |
| `LLM_EXTERNAL_DATA_ENABLED` | `false` | Bounded prompt injection defense |
| `LLM_PRIMARY_PROVIDER` | `deterministic` | Offline fallback for zero billing risk |
| `FRONTEND_URL` | `https://sentinelops-black.vercel.app` | Primary frontend origin |
| `CORS_ALLOWED_ORIGINS` | `https://sentinelops-black.vercel.app` | Browser CORS whitelist |
| `DATABASE_URL` | Supabase Transaction Pooler URL (`:6543`) | Authoritative PostgreSQL connection |
| `SUPABASE_URL` | `https://<ref>.supabase.co` | Supabase API endpoint |
| `SUPABASE_ANON_KEY` | Public JWT Anon Key | Client-facing read token |
| `SUPABASE_SERVICE_ROLE_KEY` | Private Service Role Secret | Bypasses RLS for system workflows |
| `UPSTASH_REDIS_REST_URL` | `https://<slug>.upstash.io` | Rate-limiting REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Bearer Token | Authenticates Upstash REST calls |
| `INGESTION_API_TOKEN` | 32-byte hexadecimal token | Telemetry ingestion auth |
| `WEBHOOK_SIGNING_SECRET` | 32-byte hexadecimal secret | HMAC SHA-256 webhook signing |
| `GITHUB_WEBHOOK_SECRET` | 32-byte hexadecimal secret | GitHub App webhook HMAC verification |
| `DEMO_CONTROL_TOKEN` | 32-byte hexadecimal token | Authorizes demo scenario triggers |