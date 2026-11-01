# SentinelOps — Public Portfolio Demo & Architecture Guide

> **Author:** Sai Krishnaa (Backend & Platform Lead) & Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec Section 4, Section 28, ADR-005, ADR-006  
> **Public Web URL:** `https://sentinelops-black.vercel.app`  
> **API Gateway URL:** `https://sentinelops-api-ug89.onrender.com`  

---

## 1. Welcome to the SentinelOps Portfolio Demo

SentinelOps is an autonomous AI-powered reliability engineering and incident remediation platform. This hosted public demonstration allows software engineers, engineering managers, and technical recruiters to explore the system end-to-end.

---

## 2. Truthful Operational Boundary: What is Live vs Simulated

| Platform Capability | Execution Nature | Implementation Details |
|---|:---:|---|
| **Frontend UI/UX** | **Live** | Next.js 15 App Router deployed on Vercel with responsive dark console design |
| **Backend REST API** | **Live** | Containerized NestJS API deployed on Render with health checks & CORS guards |
| **Data Persistence** | **Live** | PostgreSQL 16 hosted on Supabase via transaction pooler |
| **Authentication & RBAC** | **Live** | Supabase Auth JWT evaluation with 3 roles (Viewer, Engineer, Admin) |
| **Rate Limiting & Caching** | **Live** | Serverless Upstash Redis sliding window enforcement |
| **Incident Investigation** | **Hybrid** | Bounded LangGraph engine running with deterministic offline fallbacks |
| **Remediation Execution** | **Simulated** | Architectural safety lock (ADR-006) strictly enforces `simulate` mode |
| **Telemetry Ingestion** | **Synthetic** | Sanitized, realistic production telemetry fixtures (no live cluster tap) |

---

## 3. Demo Roles & Permissions Matrix

To provide a safe public experience without risking operational abuse or infrastructure corruption:

1. **Public Visitor (Viewer Role):**
   - **Default Role:** All anonymous visitors start as `viewer`.
   - **Allowed Actions:** Inspect dashboard trends, browse monitored services, view incident timelines, inspect evidence packages, preview runbooks, and read post-incident reports.
   - **Blocked Actions:** Triggering synthetic scenarios, approving remediation proposals, or executing infrastructure fixes (blocked by server-side HTTP 403 Forbidden).

2. **On-Call SRE (Engineer Role):**
   - **Access:** Switchable via demo role selector on the login screen.
   - **Allowed Actions:** All Viewer capabilities + trigger synthetic demo scenarios and add incident timeline notes.

3. **Platform Administrator (Admin Role):**
   - **Access:** Restricted operator role.
   - **Allowed Actions:** All Engineer capabilities + approve simulated remediation proposals and export compliance audit logs.

---

## 4. Cold-Start Notice

The backend API runs on **Render's Free Tier**, which automatically spins down after 15 minutes of inactivity:

- **If the service is warm:** Pages load dynamic API data in **under 300ms**.
- **If the service is cold:** The first request takes **30 to 60 seconds** while Render provisions the container.
- **Graceful Handling:** The frontend UI displays cached fixture summaries immediately, preventing blank screens or unhandled errors during wake-up.