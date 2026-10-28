# SentinelOps — Interactive Demo Storyboard & Screen Wireflows

> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Status:** Foundation Specification  
> **Owning Workstream:** `product-journey`  
> **Traceability:** Spec §10 (Screens 1–10), Appendix N, Appendix P  

---

## 1. Design Philosophy & Aesthetic Direction

SentinelOps rejects generic chatbot wrappers and consumer layouts. The interface is engineered as an **operations-grade telemetry cockpit** inspired by high-craft developer tools (Linear, Datadog, Vercel, and Cloudflare):

- **Theme & Palette:** Dark-mode first (`zinc-950` background `#09090B`, `zinc-900` card surfaces `#18181B`, `zinc-800` borders `#27272A`).
- **Status Accents:**
  - `Red-500` / `Rose-500`: Critical alerts, HTTP 500 spikes, failed health checks.
  - `Amber-500` / `Yellow-400`: High severity, latency degradations, pending approvals.
  - `Emerald-500` / `Green-400`: Healthy services, verified simulations, 200 OK.
  - `Indigo-500` / `Violet-400`: AI investigation engine, hypothesis confidence indicators.
  - `Sky-500` / `Cyan-400`: Commit SHAs, code locations, telemetry links.
- **Typography:** Inter for high-legibility UI text; JetBrains Mono for telemetry timestamps, error codes, commit hashes, and log snippets.
- **Density:** High information density with collapsible tabs, keyboard navigability, and clear visual hierarchy.

---

## 2. Global Shell Wireframe (Navigation & Status)

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│  [✦ SentinelOps]  │ Profile: Hosted Fixture (H) │ 🟡 Backend: Ready │ Role: Viewer (Public Demo) │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ☰ SIDEBAR         │ TOP BANNER: ⚠️ SYNTHETIC DATA MODE ACTIVE — ALL REMEDIATIONS ARE SIMULATED  │
│                   ├──────────────────────────────────────────────────────────────────────────────┤
│ 📊 Overview       │ [Screen Content Area]                                                        │
│ 🚨 Incidents (1)  │                                                                              │
│ ⚙️ Services (3)   │                                                                              │
│ 🧠 Investigations │                                                                              │
│ 📖 Runbooks       │                                                                              │
│ 🛡️ Approvals      │                                                                              │
│ 📄 Reports        │                                                                              │
│ ⚙️ Settings       │                                                                              │
└───────────────────┴──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Screen 1: Operations Overview (`/overview`)

Displays fleet-wide health status, active incidents, degraded services, latency trends, and a prominent demo scenario launcher:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Active Incident Overview                                      [⚡ Trigger Demo Scenario ▼]       │
├─────────────────────┬─────────────────────┬─────────────────────┬────────────────────────────────┤
│ OPEN INCIDENTS      │ CRITICAL ALERTS     │ DEGRADED SERVICES   │ MTTR (SYNTHETIC 7D)            │
│ 1 Active            │ 1 Unresolved        │ 1 of 3 Impacted     │ 4m 12s (-32%)                  │
├─────────────────────┴─────────────────────┴─────────────────────┴────────────────────────────────┤
│ 🚨 ACTIVE INCIDENT BANNER                                                                        │
│ INC-0001: High HTTP 500 error rate in checkout-service following v1.4.2 deployment              │
│ Status: Investigating │ Severity: Critical │ Service: checkout-service │ Age: 4m ago            │
│ [View Workspace ➔]                                                                              │
├───────────────────────────────────────────────────┬──────────────────────────────────────────────┤
│ SERVICE HEALTH & LATENCY SPARKLINE (Last 1 Hour)   │ RECENT DEPLOYMENTS (Linked GitHub Repos)     │
│ checkout-service: █▆▅▆▇███ p99: 1420ms (DEGRADED) │ • checkout-service @ 9f8e7d6 (4m ago)        │
│ inventory-service: ▂▂▂▂▂▂▂▂ p99: 42ms   (HEALTHY)  │ • inventory-service @ a1b2c3d (2h ago)       │
│ notification-svc:  ▂▂▃▂▂▂▂▂ p99: 68ms   (HEALTHY)  │ • payment-gateway   @ e5f6a7b (1d ago)       │
└───────────────────────────────────────────────────┴──────────────────────────────────────────────┘
```

---

## 4. Screen 2: Incident Directory & Search (`/incidents`)

Filterable, searchable directory of all synthetic and historical incidents with status and severity badges:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Incidents Directory                                                  [+ Create Manual Incident]  │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 🔍 [Search incidents by ID, title, or service...     ]  Filter: [Severity ▼] [Status ▼] [Env ▼]  │
├──────────┬──────────────────────────────────────────┬──────────┬──────────────┬────────┬─────────┤
│ ID       │ Title                                    │ Severity │ Status       │ Target │ Age     │
├──────────┼──────────────────────────────────────────┼──────────┼──────────────┼────────┼─────────┤
│ INC-0001 │ High HTTP 500 error rate in checkout...  │ CRITICAL │ INVESTIGATING│checkout│ 4m ago  │
│ INC-0002 │ Memory leak leading to container OOM...  │ HIGH     │ RESOLVED     │notif-w │ 2d ago  │
│ INC-0003 │ Upstream payment gateway timeout...      │ HIGH     │ RESOLVED     │payment │ 5d ago  │
│ INC-0004 │ Read-replica lag exceeding threshold...  │ MEDIUM   │ RESOLVED     │postgres│ 12d ago │
├──────────┴──────────────────────────────────────────┴──────────┴──────────────┴────────┴─────────┤
│ Showing 1-4 of 4 incidents                                           [« First] [‹ Prev] [1] [Next ›]│
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Screen 3: Incident Workspace (`/incidents/:id`)

The unified incident command center with tabbed navigation:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ INC-0001 │ High HTTP 500 error rate in checkout-service        │ [Critical] [Investigating]     │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ [Summary] [Timeline] [Metrics & Logs] [AI Investigation] [Runbooks] [Remediation] [Audit] [Report]│
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ SUMMARY TAB CONTENT                                                                              │
│ • Service: checkout-service (Tier-1 Core Service) │ Repository: github.com/org/checkout-service   │
│ • Environment: production │ Impact: 18.4% of checkout payment requests failing with HTTP 500     │
│ • Assignee: Taylor (SRE Responder) │ Version: 1 (Optimistic Locking Active)                     │
│ • Detected: 2026-10-28 12:05:00 UTC │ Last Updated: 2026-10-28 12:06:30 UTC                      │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ TIMELINE STREAM                                                                                  │
│ 12:05:00 UTC │ 🚀 Deployment checkout-service:v1.4.2 complete (commit 9f8e7d6)                   │
│ 12:05:14 UTC │ ⚠️ Latency spike: p99 increased from 45ms to 1420ms                               │
│ 12:05:22 UTC │ 🚨 Alert fired: HighErrorRate (>5% for 1m)                                        │
│ 12:05:30 UTC │ 📋 Incident INC-0001 created automatically by alert correlation                   │
│ 12:06:00 UTC │ 🧠 LangGraph AI Investigation initiated                                           │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Screen 4: Real-Time AI Investigation Console (`/incidents/:id?tab=investigation`)

Visual LangGraph execution pipeline with cited evidence cards and deterministic fallback:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ LangGraph Investigation Pipeline: INC-0001                                  Status: [Completed]  │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ [✔ Ingestion] ➔ [✔ Correlation] ➔ [✔ Telemetry Extraction] ➔ [✔ Hypothesis Ranking] ➔ [✔ Done]   │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ HYPOTHESIS CANDIDATES                                                                            │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ ✦ Hypothesis #1 (Confidence: 94% — High) [Primary Identified Cause]                         │ │
│ │ Root Cause: PostgreSQL connection pool size exhaustion under concurrent checkout traffic.     │ │
│ │                                                                                              │ │
│ │ CITED EVIDENCE ITEMS:                                                                        │ │
│ │ • [EV-001] Log Spike: "FATAL: remaining connection slots are reserved for non-replication"  │ │
│ │ • [EV-002] Metric Saturation: pool.active_connections = 10/10 (100% saturation for 3m)       │ │
│ │ • [EV-003] Commit Diff: 9f8e7d6 introduced unpooled client instantiations in batch handler   │ │
│ │ • [EV-004] Source Mapping: checkout-service/src/db.ts:42                                     │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ Hypothesis #2 (Confidence: 12% — Unlikely)                                                   │ │
│ │ Upstream network partition to payment gateway (rejected: gateway latency steady at 38ms)      │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Screen 5: Remediation Review & Simulation Panel (`/incidents/:id?tab=remediation`)

Safety-guarded dry-run simulation interface with role-based authorization controls:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ ⚠️ SIMULATION MODE — LIVE MUTATIONS DISABLED BY CONTRACT                                         │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ PROPOSED REMEDIATION ACTION                                                                      │
│ Action Type: kubernetes.deployment.rollback                                                      │
│ Target: checkout-service deployment (rollback to commit a1b2c3d / image tag v1.4.1)              │
│ Rationale: Immediately restores known stable database connection pool configuration.            │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ SAFETY PRE-CONDITIONS & RISK AUDIT                                                               │
│ [✔] Action registered in safe remediation catalog (§10)                                          │
│ [✔] Target service has valid previous stable replica set (v1.4.1)                               │
│ [✔] Zero breaking database schema migrations introduced in v1.4.2                                │
│ [!] Execution mode: STRICTLY SIMULATED (No real cluster modification)                             │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ APPROVAL CONTROLS                                                                                │
│ Public Viewer Role: [🔒 Approval Disabled — Requires SRE Responder Role]                         │
│ Responder Role:     [✔ Approve & Run Simulation]  [✕ Reject Proposal]                            │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ SIMULATED TERMINAL OUTPUT                                                                        │
│ $ kubectl rollout undo deployment/checkout-service -n production --dry-run=server                │
│ [SIMULATION] deployment.apps/checkout-service rolled back to revision 41                        │
│ [SIMULATION] Synthetic telemetry verify: p99 latency returning to 45ms. Status: VERIFIED HEALTHY │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 8. Screen 6: Services Directory & Service Detail (`/services` and `/services/:id`)

Service catalog showing dependencies, error rates, latency percentiles, and active deployments:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Service Catalog: checkout-service                                     Status: [DEGRADED]         │
├──────────────────────┬──────────────────────┬──────────────────────┬─────────────────────────────┤
│ SERVICE TIER         │ HTTP ERROR RATE      │ LATENCY (p99)        │ ACTIVE DEPLOYMENT           │
│ Tier-1 Core          │ 18.4% (Threshold: 1%)│ 1420ms (Target: 50ms)│ v1.4.2 (commit 9f8e7d6)     │
├──────────────────────┴──────────────────────┴──────────────────────┴─────────────────────────────┤
│ TOPOLOGY & DEPENDENCIES                                                                          │
│ [frontend-web] ──HTTP──➔ [checkout-service] ──TCP──➔ [postgres-cluster:5432]                     │
│                                           └──HTTP─➔ [payment-gateway-adapter]                    │
├───────────────────────────────────────────────────┬──────────────────────────────────────────────┤
│ SERVICE METRICS (Bounded Window)                  │ RECENT COMMITS & RELEASES                    │
│ Latency (p50/p95/p99) over last 2 hours           │ • 9f8e7d6 - feat: batch reservation (v1.4.2) │
│ Error rate by HTTP status code (500 vs 400)       │ • a1b2c3d - fix: handle null token (v1.4.1)  │
└───────────────────────────────────────────────────┴──────────────────────────────────────────────┘
```

---

## 9. Screen 7: Runbook Catalog & Editor (`/runbooks`)

Searchable standard operating procedures with markdown viewing and parameter verification:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Runbook Catalog                                                         [+ Add New Runbook]      │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ 🔍 [Search runbooks by keyword or tag...             ]  Tag: [kubernetes ▼] [database ▼]         │
├────────────┬─────────────────────────────────────────────────┬──────────┬─────────────┬──────────┤
│ ID         │ Title                                           │ Category │ Version     │ Updated  │
├────────────┼─────────────────────────────────────────────────┼──────────┼─────────────┼──────────┤
│ RB-K8S-001 │ Deployment Rollback & Revision Verification     │ Compute  │ v1.2.0      │ 2w ago   │
│ RB-DB-004  │ Postgres Connection Pool Saturation Triage      │ Database │ v2.0.1      │ 1m ago   │
│ RB-NET-002 │ Payment Gateway Circuit Breaker Reset           │ Network  │ v1.0.0      │ 3m ago   │
├────────────┴─────────────────────────────────────────────────┴──────────┴─────────────┴──────────┤
│ RUNBOOK VIEWER: RB-DB-004 (Postgres Connection Pool Saturation Triage)                           │
│ 1. Verify pool metrics via Prometheus: `sum(pg_stat_activity_count) by (state)`                  │
│ 2. Check idle-in-transaction connection leaks from unclosed client instances                     │
│ 3. If saturation > 90%, initiate safe simulated pool scale or deployment rollback                │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 10. Screen 8: Incident Post-Mortem Reports & Export (`/reports` and `/incidents/:id/report`)

Interactive post-mortem generator with markdown and evidence bundle downloads:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Incident Post-Mortem Report: INC-0001                   [📄 Export PDF] [📋 Copy MD] [💾 JSON]   │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ EXECUTIVE SUMMARY                                                                                │
│ On 2026-10-28 at 12:05 UTC, checkout-service experienced a severe degradation resulting in 18.4% │
│ transaction failures. Root cause was isolated to connection pool exhaustion introduced in v1.4.2 │
│ Total Downtime: 4m 12s │ Customer Impact: ~340 checkout attempts failed │ MTTR: 4m 12s           │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ROOT CAUSE ANALYSIS & EVIDENCE CITATIONS                                                         │
│ LangGraph analysis confirmed hypothesis #1 with 94% confidence grounded in EV-001 through EV-004.│
│ Code change at commit 9f8e7d6 bypassed singleton pool client instantiating raw TCP connections.  │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ACTION ITEMS & PREVENTATIVE MEASURES                                                             │
│ • [RB-DB-004] Automate connection pool alarms at 80% saturation threshold (Owner: Alex)          │
│ • [CI-LINT] Add static analysis rule blocking unpooled database client instantiation (Owner: Sai)│
│ • [RUNBOOK] Publish automated rollback procedure for checkout-service (Owner: Shylesh)           │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 11. Screen 9: Settings, Governance & Integrations Panel (`/settings`)

Role selection, telemetry health checks, and AI provider status without exposing secrets:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ Platform Settings & Integration Governance                                                       │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ACTIVE ROLE SWITCHER (Demo Sandbox Mode)                                                         │
│ ( ) Viewer (Read-Only Public Visitor)                                                            │
│ (•) SRE Responder (Can investigate, trigger scenarios, approve simulated actions)                │
│ ( ) Platform Admin (Full platform governance and configuration)                                  │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ INTEGRATIONS & TELEMETRY SOURCE HEALTH (Zero Secrets Exposed)                                    │
│ • Prometheus Telemetry Collector: [🟢 CONNECTED] (Endpoint: configured, Scrape interval: 15s)    │
│ • Loki Log Aggregator:            [🟢 CONNECTED] (Endpoint: configured, Ingestion active)        │
│ • GitHub App Integration:         [🟢 INSTALLED] (App ID: 1049281, Permissions: read-only)      │
│ • Redis Cache / Rate Limiter:     [🟢 HEALTHY]   (Upstash hosted, Quota remaining: 98%)          │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ AI PROVIDER STATUS & FALLBACK ORDER                                                              │
│ Primary Provider:   Gemini 2.5 Flash   [🟢 HEALTHY — Latency: 420ms]                             │
│ Fallback Provider:  Groq Llama 3.3 70B [🟢 STANDBY — Ready]                                      │
│ Deterministic Mode: Hardcoded Rules    [🟢 ACTIVE — 100% Availability]                           │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 12. Screen 10: Global UX, Cold-Start & Error Boundaries

Resilience overlays, cold-start radar modal, and error boundary recovery:

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│ 🛰️ Render Free-Tier Compute Cold-Start Screen (Auto-dismisses upon backend health ping)           │
│                                                                                                  │
│                                  ╭───────────╮                                                   │
│                                  │  ◎ 📡 ⌁   │                                                   │
│                                  ╰───────────╯                                                   │
│                                                                                                  │
│                       SentinelOps Cloud Backend is Waking Up                                     │
│                Render free-tier instances spin down after 15 minutes of inactivity.              │
│                 Initial spin-up requires ~45–60 seconds. Standby while we connect...             │
│                                                                                                  │
│                       [■■■■■■■■■■■■■■■■■■□□□□□□] 68% Connecting...                              │
│                                                                                                  │
│                              [Ping Health Endpoint Now]                                          │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 13. Accessibility & Interface Ergonomics (WCAG 2.1 AA)

- **Contrast Ratios:** Minimum `4.5:1` contrast ratio enforced across all prose text and background combinations (`zinc-100` on `zinc-950` achieves `15.8:1`); `3.0:1` minimum for interactive UI boundaries and graphical badges.
- **Dynamic Updates (`aria-live`):** SSE investigation streams and live metric updates declare `aria-live="polite"` regions so assistive technology conveys status changes without interrupting focus.
- **Keyboard Trapping & Modals:** Modals (Scenario Selector, Confirmation Dialogs) implement strict focus trapping with `Escape` dismiss and return focus to triggering element.
- **Typography Tokens:** Interface elements use `Inter` with distinct weight steps; log snippets, telemetry IDs, Git commit hashes, and JSON previews use `JetBrains Mono`.
