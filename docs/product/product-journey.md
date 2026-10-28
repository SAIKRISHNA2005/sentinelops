# SentinelOps — Product User Journey & Experience Architecture

> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Status:** Foundation Specification  
> **Owning Workstream:** `product-journey`  
> **Traceability:** Spec §1, §6, §10, Appendix P  

---

## 1. Executive Product Vision

SentinelOps is not an open-ended conversational chatbot that ingests pasted logs. It is a **repository-aware incident operations console** purpose-built for Site Reliability Engineers (SREs), DevOps teams, and platform operators. 

It connects an authorized GitHub repository at an immutable commit SHA with real-time OpenTelemetry metrics, structured logs, and service dependency graphs. The user experience balances dense, operational telemetry with an explainable AI investigation loop and strict simulation safeguards.

---

## 2. Core Personas & Permission Boundaries

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. Public Portfolio Visitor (Taylor) — Role: Viewer                         │
│ - Target Profile: Hosted Profile H (Vercel + Render + Supabase + Upstash)   │
│ - Capabilities: Can trigger bounded synthetic scenarios, inspect seeded    │
│   evidence, explore deterministic AI hypotheses, and view completed         │
│   simulated remediation. CANNOT approve actions, execute jobs, or edit data.│
└─────────────────────────────────────────────────────────────────────────────┘
                                      ▲
                                      │ Strictly Enforced Server-Side Barrier
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 2. On-Call Incident Responder (Alex) — Role: Responder                      │
│ - Target Profile: Profile L (Local Docker Compose) / Profile H (Authenticated)│
│ - Capabilities: Manages live incidents, launches LangGraph investigations,   │
│   approves version-bound remediation plans, and modifies service statuses.   │
└─────────────────────────────────────────────────────────────────────────────┘
                                      ▲
                                      │
┌─────────────────────────────────────────────────────────────────────────────┐
│ 3. Platform Administrator / Lead (Jordan) — Role: Admin                     │
│ - Target Profile: Profile L & E                                             │
│ - Capabilities: Manages runbooks, configures tenant integrations, audits    │
│   security logs, monitors Upstash Redis quota usage, and triggers drills.   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. The 6-Stage Incident Operations Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / Visitor
    participant UI as Next.js Console
    participant API as NestJS Backend (Profile H/L)
    participant Engine as LangGraph / Fallback
    participant DB as Supabase PostgreSQL

    Note over User,DB: Stage 1: Trigger & Detection
    User->>UI: Clicks "Trigger Demo Scenario" (e.g. bad-deployment)
    UI->>API: POST /api/v1/scenarios/bad-deployment/execute
    API->>DB: Insert INC-0001 (status: investigating, isFixture: true)
    API-->>UI: Return ScenarioExecutionResult (INC-0001)

    Note over User,DB: Stage 2: Telemetry Triage & Correlation
    UI->>API: GET /api/v1/incidents/INC-0001
    API-->>UI: IncidentDetail (summary, affectedComponents, evidenceIds)
    UI->>UI: Display Live vs Fixture Badge & Metric Trends

    Note over User,DB: Stage 3: Bounded AI Investigation
    User->>UI: Clicks "Run Investigation"
    UI->>API: POST /api/v1/incidents/INC-0001/investigate
    API->>Engine: Run bounded tool loop (get_context, query_logs, get_metrics)
    Engine-->>API: Ranked hypotheses with evidence citations & commit SHA
    API-->>UI: Stream status & final investigation results

    Note over User,DB: Stage 4: Hypothesis Evaluation
    UI->>User: Displays Confidence Card (Root Cause: Connection Pool Exhaustion)
    User->>UI: Inspects exact code window (checkout-service/src/db.ts:42)

    Note over User,DB: Stage 5: Simulated Remediation Review
    UI->>User: Presents Remediation Proposal (Pool size increase to 50)
    alt Role = Viewer (Public Visitor)
        UI->>User: Action disabled: "Approval requires Responder role"
        UI->>User: Shows seeded simulated outcome (Read-Only)
    else Role = Responder / Admin
        User->>UI: Clicks "Approve & Execute (Simulate)"
        UI->>API: POST /api/v1/remediations/:id/approve { version: 1 }
        API->>DB: Validate version, record audit log, transition status
        API-->>UI: 200 OK (Simulation Verified)
    end

    Note over User,DB: Stage 6: Post-Mortem & Report Export
    User->>UI: Clicks "Generate Post-Mortem Report"
    UI->>API: GET /api/v1/incidents/INC-0001/report?format=markdown
    API-->>UI: Downloadable sanitized incident report
```

---

## 4. Key User Workflows & UX Edge Cases

### A. Free-Tier Cold-Start Experience (Render Free Spin-Down)
When a public evaluator visits the hosted portfolio after 15 minutes of inactivity:
1. Next.js dashboard detects backend spin-up delay on initial `GET /api/v1/health`.
2. UI displays an unobtrusive, polite status banner:
   > ⏳ **Backend waking up from free-tier sleep (~45s)...**  
   > *Render Free instances spin down during inactivity to conserve resources. Your session will load automatically.*
3. Automatic exponential backoff polling (`3s`, `6s`, `10s`) ensures a seamless transition once the health check responds `200 OK`.

### B. Upstream AI Outage / Fallback UX
If external LLM providers (OpenRouter / Groq) hit rate limits or downtime:
1. Investigation engine automatically pivots to deterministic rule-based correlation.
2. UI prominently displays an honest diagnostic badge:
   > ℹ️ **Investigation Completed via Deterministic Fallback Engine**  
   > *External LLM quota exhausted or unconfigured. Hypotheses generated via rule-based telemetry matching.*
3. No broken UI states, no infinite spinners, and zero 500 crashes.

### C. Public Demo Abuse & Concurrency Safeguards
To safeguard free-tier limits (Upstash 500k commands/mo and Supabase 500 MB):
1. Public visitors are limited to 5 scenario triggers per 10-minute window per IP.
2. Rate-limited requests return a clean RFC 7807 error modal explaining the cooldown period.
3. All visitor-created demo records are tagged `isFixture: true` and automatically swept by background retention routines.

