# SentinelOps — Frontend & Product Acceptance Checklist

> **Document Status:** Authoritative  
> **Traceability:** Spec §10 (Screens 1–10), Spec §25.3 (Playwright E2E Journeys A–J), Spec §31, WCAG 2.1 AA  
> **Author & Owner:** Team Member 2 (TM2) — Shylesh Kumar (Frontend & Product Lead)  
> **Reviewer:** Team Member 1 (TM1) — Sai Krishnaa (Backend & Platform Lead)  
> **Last Updated:** 2026-10-28  

---

## 1. Purpose & Quality Invariants

This document establishes the definitive acceptance criteria for all user-facing interfaces, interaction workflows, and frontend validation suites across the SentinelOps platform. Every screen, component, and user journey must satisfy these criteria before receiving phase gate approval.

### Non-Negotiable Frontend Invariants:
1. **Operations-Console Aesthetic:** Dense, high-legibility operations dashboard styling; never a consumer chat application or generic AI template.
2. **Postgres is Truth, UI Reflects Server State:** No optimistic UI updates for security-sensitive state transitions (remediation approvals, role switches, incident closures).
3. **Honest System States:** Never display false zeros when telemetry collectors or services are unreachable; always display explicit `"Metrics Unavailable"` or `"Source Disconnected"` alerts.
4. **Zero Client Secrets:** No private keys, database connection strings, or unredacted provider tokens in Next.js client bundles or DOM elements (`NEXT_PUBLIC_` restricted strictly to non-sensitive endpoints).
5. **Accessible by Design:** Zero automated WCAG 2.1 AA violations via `@axe-core/playwright`.

---

## 2. Global Interface & Ergonomics Guardrails

### 2.1 Typography, Contrast & Color System (WCAG 2.1 AA)
- [ ] **Contrast Ratios:** Text-to-background contrast ratio meets or exceeds `4.5:1` for regular text and `3.0:1` for large text (18pt+) and active graphical UI components.
- [ ] **Type Hierarchy:** System utilizes `Inter` for interface prose and labels; `JetBrains Mono` for log streams, telemetry identifiers, code snippets, Git SHAs, and JSON inspectors.
- [ ] **Color Semantic Discipline:**
  - Red / Critical (`#EF4444` / `#DC2626`): Unhandled exceptions, P1 incidents, failed health checks, destructive confirmations.
  - Amber / Warning (`#F59E0B` / `#D97706`): Degraded services, P2 incidents, pending approvals, provider fallback warnings.
  - Green / Healthy (`#10B981` / `#059669`): Operational services, passed verifications, completed simulations.
  - Blue / Active (`#3B82F6` / `#2563EB`): Active investigations, selected filters, primary navigation tabs.
  - Zinc / Neutral (`#09090B` to `#FAFAFA`): Structural console chrome, borders, card backgrounds.

### 2.2 Keyboard Navigation & Focus Management
- [ ] **Full Keyboard Operability:** All interactive components (tabs, modals, buttons, table rows, filter dropdowns) are reachable and operable via keyboard (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`, `Arrow` keys).
- [ ] **Visible Focus Rings:** Unbroken, high-contrast 2px focus indicators (`ring-2 ring-blue-500 ring-offset-zinc-950`) visible across all interactive elements during keyboard navigation.
- [ ] **Modal Focus Trapping:** When the Scenario Selector or Remediation Confirmation modal opens, keyboard focus is trapped within the dialog and returns to the triggering button upon dismissal (`Escape`).
- [ ] **Skip to Main Content:** Accessible landmark skip link present at the root of the document for screen-reader and keyboard-only users.

### 2.3 Screen Readers & ARIA Landmarks
- [ ] **Semantic HTML:** Page layouts structured using semantic HTML5 elements: `<header>`, `<nav>`, `<main>`, `<aside>`, `<section>`, and `<article>`.
- [ ] **Dynamic Updates (`aria-live`):** Live log streaming and investigation stage transitions announce changes via `aria-live="polite"` regions without interrupting user reading flow.
- [ ] **Accessible Iconography:** Every SVG icon contains either an accessible `aria-label` or is marked `aria-hidden="true"` with accompanying visible text.

### 2.4 Responsive Breakpoints & Viewport Constraints
- [ ] **Target Display:** Primary target resolution is desktop operations console: `1440px × 900px`.
- [ ] **Supported Desktop Range:** Fully supported from `1280px` minimum width up to `2560px` ultra-wide displays.
- [ ] **Compact / Mobile Viewport (<1024px):** If accessed on tablet or mobile viewports, the application displays a prominent, non-blocking informational alert:
  > *"SentinelOps is optimized for desktop incident operations (1280px+). Displaying condensed view-only interface."*

### 2.5 Infrastructure Cold-Start & Resilience UX
- [ ] **Render Free-Tier Cold-Start Screen:** When `GET /api/v1/health` times out or returns initial 502/503 during Render spin-up (~45–60s), the UI displays a dedicated radar pulse loading screen:
  > *"SentinelOps Cloud API is waking up on free-tier compute (~45s). Preserving session state..."*
- [ ] **Synthetic Data Indicator:** In Profile H (Public Hosted Demo), a persistent top banner clearly states:
  > *"SYNTHETIC FIXTURE MODE — Read-Only Public Portfolio Experience. Live infrastructure mutations disabled."*

---

## 3. Screen-by-Screen Acceptance Criteria (Spec §10)

### Screen 1: Operations Overview Dashboard
- [ ] Displays high-level health cards: Open Incidents (by Severity P1–P4), Active Investigations, Degraded Services, and 24h MTTR.
- [ ] Prominent primary action button: `[ Trigger Demo Scenario ]` triggering the scenario modal.
- [ ] Error-rate and latency trend sparklines include explicit time-window labels (`Last 1 Hour`, `Last 24 Hours`).
- [ ] If Prometheus telemetry is unavailable, metric cards display an explicit yellow warning banner: `"Telemetry Unavailable"`, never displaying misleading `0.00%` error rates.
- [ ] Recent alert stream and recent deployment markers correlate against current timeline markers.

### Screen 2: Incident Directory & Search
- [ ] Multi-column table displaying Incident ID (`INC-\d{4}`), Title, Severity badge (P1 Critical to P4 Low), Service tag, Lifecycle Status (`Investigating`, `Identified`, `Mitigating`, `Resolved`), Assignee, and Age.
- [ ] Real-time search filter matching title and incident ID.
- [ ] Filter dropdowns for Severity, Status, and Target Service.
- [ ] Table supports sorting by Age / Timestamp and Severity.
- [ ] Empty search state renders an actionable fallback: `"No incidents match your filter. [ Reset Filters ]"`.

### Screen 3: Incident Workspace (Multi-Tab Layout)
- [ ] Sticky Header displaying Incident ID, title, severity indicator, target service badge, and environment (`production` / `staging`).
- [ ] Tabs clearly partitioned:
  1. `Summary`: Executive brief, impact radius, assigned responders.
  2. `Timeline`: Chronological event log (alerts, deployments, AI investigation notes, human approvals).
  3. `Metrics & Logs`: Correlated telemetry graphs with bounded incident time window.
  4. `AI Investigation`: Live graph reasoning steps, candidate hypotheses, and linked evidence items.
  5. `Runbooks`: Matched standard operating procedures with parameter verification.
  6. `Remediation`: Safety-checked action proposals, simulation outputs, and approval gates.
  7. `Audit History`: Immutable log of every approval, state change, and verification attempt.
  8. `Report`: Markdown post-mortem generator and JSON evidence exporter.

### Screen 4: Real-Time AI Investigation Console
- [ ] Clear investigation status indicator: `Queued` → `Running` → `Completed` | `Failed` | `Inconclusive`.
- [ ] Visual LangGraph workflow step tracker highlighting current active node: `Telemetry Ingestion` → `Log Parsing` → `Source Mapping` → `Hypothesis Ranking`.
- [ ] Zero fabricated progress: Progress bars represent discrete server-side graph transitions; no synthetic client-side countdown timers.
- [ ] Hypothesis Cards show confidence score (e.g. `94% Confidence`), supporting evidence reference links (e.g. `[EV-001]`, `[EV-002]`), and root-cause summary.
- [ ] Inconclusive state clearly rendered when telemetry is insufficient: displays candidate next checks without inventing unproven root causes.

### Screen 5: Remediation Review & Simulation Panel
- [ ] Proposal Card displays proposed action type (e.g., `kubernetes.deployment.rollback`), target resource (`checkoutservice-pod`), and rationale.
- [ ] Visual **SIMULATION MODE** banner with amber striping to indicate safe dry-run execution.
- [ ] Pre-conditions and risk evaluation checklist displayed prior to approval button.
- [ ] Dual-state approval controls:
  - Viewer role: `[ Approve & Simulate ]` button is disabled with tooltip: *"Viewer role cannot approve remediation actions."*
  - Responder/Admin role: Enabled `[ Approve & Simulate ]` button requiring secondary confirmation dialog.
- [ ] Post-simulation output view displaying simulated terminal output, verification health check, and rollback status.

### Screen 6: Services Directory & Service Detail
- [ ] Service inventory list showing: Name, Environment, Health Status (`Healthy`, `Degraded`, `Outage`), Active Deployments, and Error Rate.
- [ ] Detail view integrates dependency topology diagram, recent deployment SHAs linked to GitHub, and correlated Prometheus latency percentiles (p50, p95, p99).

### Screen 7: Runbook Catalog & Versioned Viewer
- [ ] Runbook catalog with search and tag filtering (`kubernetes`, `database`, `deployment`).
- [ ] Markdown runbook viewer rendering step-by-step triage procedures, parameterized CLI snippets, and rollback checklists.
- [ ] Version badge (e.g. `v1.2.0`) and last updated audit timestamp displayed.

### Screen 8: Incident Post-Mortem Report & Data Export
- [ ] Auto-generated post-mortem template incorporating incident timeline, root cause hypothesis, supporting evidence citations, and remediation log.
- [ ] Post-mortem editor allowing responders to add executive summary notes and preventative action items.
- [ ] One-click export options: `[ Export Markdown ]` and `[ Export JSON Evidence Bundle ]`.

### Screen 9: Settings, Governance & Integrations Panel
- [ ] Role switcher for demo purposes (Viewer vs Responder vs Admin) with clear visual indication of active capabilities.
- [ ] Telemetry source status indicators: Prometheus (`Connected` / `Unreachable`), Loki (`Connected` / `Unreachable`), GitHub App (`Configured` / `Not Installed`).
- [ ] AI Provider Selector showing configured LLM providers (e.g., Gemini 2.5 Flash, Groq, Anthropic) with health ping indicators.
- [ ] Security safeguard: **Zero raw API keys or database connection strings visible**; only status tags (`Configured`, `Active`).

### Screen 10: Global UX, Empty States & Error Boundaries
- [ ] React Error Boundary wrapping major panels: gracefully catches component errors and presents a localized reset button rather than crashing the entire console.
- [ ] Dedicated 404 and 409 Conflict toast notifications when optimistic locking detects concurrent modifications.
- [ ] Polished skeleton loaders for table rows and metric cards during initial data fetch.

---

## 4. End-to-End User Journey Verification (Spec §25.3 Playwright Tests)

| Journey Code | Name | Primary User Workflow | Automated Verification Check |
|---|---|---|---|
| **E2E-A** | **Incident Investigation** | Trigger `bad-deployment` scenario → open incident `INC-0001` → observe AI graph execution → verify evidence references `EV-001` to `EV-004` → review hypothesis. | Investigation completes with >90% confidence; evidence pills link directly to raw log lines. |
| **E2E-B** | **Safe Remediation Gate** | Review remediation proposal → attempt execution as Viewer (denied) → switch to Responder → approve proposal → execute simulation → verify green health status. | Execution disallowed without approval; simulation yields verified outcome on timeline. |
| **E2E-C** | **AI Provider Outage & Fallback** | Disconnect primary AI provider → trigger investigation → observe fallback to secondary provider or deterministic rules engine. | Investigation succeeds; UI indicates fallback provider used; zero crashed states. |
| **E2E-D** | **Role Authorization Boundary** | Navigate as Public Viewer (`role: viewer`) → verify write/approve buttons are disabled; attempt direct API POST (rejected 403); verify read access to evidence. | Viewer cannot mutate state; read operations fully functional. |
| **E2E-E** | **Inconclusive Investigation** | Trigger `insufficient-evidence` scenario → AI analysis completes without inventing root cause → displays "Inconclusive" with recommended diagnostics. | Hypothesis marked inconclusive; no hallucinated commits or error codes. |
| **E2E-F** | **Redis Degraded Mode** | Simulate Redis cache outage → verify incident lists, workspace tabs, and metrics load directly from PostgreSQL without error. | Noticeable latency increase handled gracefully; zero 500 errors. |
| **E2E-G** | **Worker Restart Resilience** | Start long-running investigation → kill worker process → restart worker → verify investigation resumes and finishes without duplicate timeline entries. | Investigation status transitions to completed; timeline events remain idempotent. |
| **E2E-H** | **Source Code Mapping** | Open stack trace from `checkoutservice` error log → click repository source reference → inspect mapped GitHub repo, commit SHA, file path, and line number. | Link targets exact commit SHA and file line; negative path handles missing mappings cleanly. |
| **E2E-I** | **GitHub Webhook Verification** | Ingest signed GitHub deployment webhook → verify deployment marker appears on incident metrics timeline; verify unsigned webhook is rejected. | Deployment event recorded once; duplicate webhooks deduplicated safely. |
| **E2E-J** | **Public Demo Sandbox Boundary** | Public visitor accesses hosted URL → verify all live mutations blocked; demo walkthrough buttons operate strictly on fixtures. | No cloud mutation endpoints accessible; budget safeguard remains intact. |

---

## 5. Visual Proof & Portfolio Verification Criteria

To satisfy the engineering evidence requirements for SentinelOps portfolio presentation (Spec §32, Appendix O):

### Video A — Hosted Public Portfolio Walkthrough (5–7 minutes):
- [ ] Hosted on Vercel (`sentinelops-demo.vercel.app`) connecting to Render backend.
- [ ] Clear demonstration of Public Viewer boundary with synthetic data banner.
- [ ] Full traversal of Screen 1 through Screen 8 in single continuous capture without cuts.
- [ ] Demonstration of Render Free cold start handling and graceful telemetry recovery.

### Video B — Engineering & Failure Mode Verification (8–10 minutes):
- [ ] Local Profile L execution running in Docker Compose with terminal visible.
- [ ] Demonstrates live worker claiming jobs via PostgreSQL `FOR UPDATE SKIP LOCKED`.
- [ ] Demonstrates intentional Redis outage with application continuing to serve traffic.
- [ ] Demonstrates primary AI provider API failure with automatic fallback to secondary provider.
- [ ] Demonstrates negative security tests: rejected unapproved remediation and blocked path traversal.

---

## 6. Phase Acceptance Sign-Off Matrix

| Requirement Area | Owner | Target Phase | Status | Verification Reference |
|---|---|---|---|---|
| User Journey & Personas | Shylesh Kumar | Phase 00 | **READY** | `docs/product/product-journey.md` |
| Console Wireflows (Screens 1–10) | Shylesh Kumar | Phase 00 | **READY** | `docs/product/demo-storyboard.md` |
| Master Evidence Ledger | Shylesh Kumar | Phase 00 | **READY** | `docs/product/evidence-inventory.md` |
| Frontend Acceptance Criteria | Shylesh Kumar | Phase 00 | **READY** | `docs/product/acceptance-checklist.md` |
| Static Contracts & Data Invariants | Sai Krishnaa | Phase 00 | **APPROVED** | `packages/contracts/` & PR #1 |
| Live Next.js Contract Fetch Integration | Shylesh Kumar | Phase 02 / 05 | **PENDING RUNTIME** | Scheduled upon Next.js app skeleton creation |
| WCAG 2.1 AA Static Token Verification | Shylesh Kumar | Phase 00 | **PASS — automated** | `tests/phase-00-frontend-verification.test.mjs` |
| WCAG 2.1 AA Live Browser Audit | Shylesh Kumar | Phase 02 / 13 | **PENDING RUNTIME** | Scheduled for future work via Playwright + `@axe-core` |
| Cold-Start & Degradation UX Spec | Shylesh Kumar | Phase 00 | **READY** | Render polling banner & fallback spec |

*Approvals required prior to Phase 01 kickoff: Sai Krishnaa (TM1) and Shylesh Kumar (TM2).*


