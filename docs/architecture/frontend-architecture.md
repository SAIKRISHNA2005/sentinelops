# SentinelOps — Next.js Frontend UX Architecture & Component Map

> **Document Status:** Authoritative Architectural Specification  
> **Traceability:** Spec §4, §8, §10, §24, §25, §31, Appendix Q.3  
> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Reviewer:** Sai Krishnaa (Backend & Platform Lead)  
> **Last Updated:** 2026-10-28  

---

## 1. Executive Summary & Architectural Vision

The SentinelOps frontend is an enterprise-grade Site Reliability Engineering (SRE) operations console built on **Next.js 15+ App Router** and **React 19 Server Components**. Designed for high-velocity incident response, telemetry correlation, AI agent reasoning inspection, and simulated remediation verification, the user interface adheres to:
1. **Server-First Data Architecture:** Maximum React Server Components (RSC) for minimal client bundle size, streaming HTML with React Suspense, and deterministic hydration.
2. **Strict Contract-Driven Types:** Zero ad-hoc DTO definitions; all data models are directly imported from the shared `@sentinelops/contracts` package.
3. **Transparent Execution Profiles:** Runtime awareness across **Profile H** (Hosted Portfolio with honest fixture indicators), **Profile L** (Local full-stack product), and **Profile E** (EC2 proof).
4. **Honest Fixture Transparency:** Prominent, subtle visual badging (`[SYNTHETIC SCENARIO]`) whenever synthetic fixtures (`isFixture: true`) are displayed.
5. **Strict Role-Based UI Gating:** Public viewers are restricted to read-only views with disabled remediation simulation and approval controls.
6. **Resilient Cold-Start Handling:** An intelligent radar polling state tailored for Render.com free-tier instances (50s spin-up period).
7. **Accessibility & Ergonomics (WCAG 2.1 AA):** High-contrast dark console theme, minimum 4.5:1 text contrast, zero reliance on color alone, full keyboard navigation, and ARIA landmarks.

---

## 2. Next.js 15+ App Router Hierarchy

The frontend application directory structure (`apps/web/app/`) leverages route groups, dynamic parameters, parallel routes, and loading skeletons:

```
apps/web/
├── app/
│   ├── (console)/
│   │   ├── layout.tsx                     # Top navigation, status ribbon, global command bar
│   │   ├── page.tsx                       # Redirects to /incidents or executive summary
│   │   ├── incidents/
│   │   │   ├── page.tsx                   # Screen 1: Command Center & Real-Time Incident Grid
│   │   │   ├── loading.tsx                # Streaming Suspense skeleton for incident cards
│   │   │   ├── error.tsx                  # RFC 7807 error boundary with retry trigger
│   │   │   └── [id]/
│   │   │       ├── layout.tsx             # Incident header banner, metadata ribbon, tabs
│   │   │       ├── page.tsx               # Screen 2: Incident Detail & Root-Cause Matrix
│   │   │       ├── telemetry/
│   │   │       │   └── page.tsx           # Screen 3: Multi-Modal Telemetry Correlator
│   │   │       ├── investigation/
│   │   │       │   └── page.tsx           # Screen 4: LangGraph Agent Reasoning Visualizer
│   │   │       ├── remediation/
│   │   │       │   └── page.tsx           # Screen 5: Simulated Remediation & Diff Studio
│   │   │       └── audit/
│   │   │           └── page.tsx           # Incident-scoped audit trail filter
│   │   ├── services/
│   │   │   └── page.tsx                   # Screen 6: Service Dependency Topology & Blast Radius
│   │   ├── jobs/
│   │   │   └── page.tsx                   # Screen 7: Background Job Queue Live Inspector
│   │   ├── audit/
│   │   │   └── page.tsx                   # Screen 8: Append-Only Security Audit Trail Ledger
│   │   └── settings/
│   │       └── page.tsx                   # Profile diagnostics, role switch, and theme settings
│   ├── api/
│   │   └── proxy/                         # Optional lightweight BFF proxy for backend routing
│   ├── layout.tsx                         # Root HTML, font providers, global theme wrapper
│   └── globals.css                        # Tailwind CSS 4 tokens and base utility rules
├── components/
│   ├── layout/                            # Navbar, Sidebar, Breadcrumbs, StatusPill
│   ├── incident/                          # IncidentCard, SeverityBadge, StatusBadge, InvariantPill
│   ├── telemetry/                         # MetricsChart, LogStreamViewer, TraceSpanWaterfall
│   ├── investigation/                     # ReasoningDAG, StepTimeline, HypothesisCard
│   ├── remediation/                       # DiffViewer, SimulationTerminal, ApprovalModal
│   ├── topology/                          # ServiceDependencyGraph, BlastRadiusDrawer
│   ├── jobs/                              # JobQueueTable, LeaseTimer, PayloadModal
│   ├── audit/                             # AuditLogTable, IntegrityBadge, MetadataDrawer
│   ├── scenarios/                         # ScenarioSelectorModal, ChaosTriggerCard
│   ├── system/                            # ColdStartRadar, ProfileIndicator, HealthPing
│   └── ui/                                # Primitives (Button, Dialog, Badge, Tooltip, Skeleton)
├── lib/
│   ├── api-client.ts                      # Typed HTTP client interfacing with NestJS API
│   ├── contracts.ts                       # Re-exports and type helpers from @sentinelops/contracts
│   ├── tokens.ts                          # WCAG-compliant design token constants
│   └── hooks/                             # usePolling, useWebSocket, useKeyboardShortcuts
└── tests/                                 # Unit, component, and accessibility test suites
```

---

## 3. Server vs. Client Component Boundaries

To maximize performance, avoid client-side waterfalls, and minimize JavaScript payload, components follow a strict boundary strategy:

| Component Path | Type | Responsibility | Rationale |
|---|---|---|---|
| `app/(console)/layout.tsx` | **Server Component** | Static navigation shell, profile detection, semantic landmarks | Zero client hydration overhead for layout frames |
| `app/(console)/incidents/page.tsx` | **Server Component** | Fetches incident list from NestJS API or fixture cache; streams Suspense boundary | Direct server-to-server data fetch with zero client waterfalls |
| `components/incident/IncidentCard.tsx` | **Server Component** | Renders static incident metadata, tags, and severity badges | Pure presentational rendering |
| `components/incident/IncidentFilterBar.tsx` | **Client Component** | Manages URL search params (`useSearchParams`, `useRouter`) for filtering | Interactive client input updating query parameters |
| `components/telemetry/MetricsChart.tsx` | **Client Component** | Canvas/SVG time-series chart rendering with cursor scrub | Interactive DOM event handling and time scrubbing |
| `components/investigation/ReasoningDAG.tsx` | **Client Component** | Interactive SVG / canvas node graph for LangGraph states | Dynamic pan, zoom, node selection, and animated edges |
| `components/remediation/SimulationTerminal.tsx` | **Client Component** | Real-time virtual terminal log streamer with autoscroll | Ephemeral streaming state and live stdout simulation |
| `components/remediation/ApprovalModal.tsx` | **Client Component** | Human-in-the-loop approval dialog with RBAC gate | Local modal state and form submission |
| `components/system/ColdStartRadar.tsx` | **Client Component** | Pulse animation and polling loop during Render cold-start | Ephemeral timer and CSS keyframe animations |

---

## 4. Detailed 10-Screen Component Map

The user interface spans 10 cohesive screens detailed in [`docs/product/demo-storyboard.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/docs/product/demo-storyboard.md). The architectural component hierarchy is mapped as follows:

```
[ConsoleLayout]
 ├── [GlobalHeader]
 │    ├── [PlatformBranding]
 │    ├── [ProfileIndicator] (Hosted [H] / Local [L] / EC2 [E])
 │    ├── [ColdStartRadar] (Pulsing radar during Render wake-up)
 │    ├── [ScenarioSwitcherTrigger]
 │    └── [RoleBadge] (Viewer / Operator / Admin)
 └── [MainViewport]
      │
      ├── Screen 1: Command Center & Real-Time Incident Grid (/incidents)
      │    ├── [KpiSummaryRibbon] (Active Incidents, Mean Time to Mitigate, Open Jobs)
      │    ├── [IncidentFilterBar] (Severity, Status, Environment, Search)
      │    └── [IncidentGrid]
      │         └── [IncidentCard] (IncidentNumber, Title, SeverityBadge, StatusBadge, [SYNTHETIC] Pill)
      │
      ├── Screen 2: Incident Detail & Root-Cause Matrix (/incidents/[id])
      │    ├── [IncidentHeroBanner] (INC-xxxx, Environment, Optimistic Version Indicator)
      │    ├── [RootCauseHypothesisCard] (Confidence Score, Primary Attribution)
      │    └── [EvidenceDrawer] (Correlated logs, metrics, commits)
      │
      ├── Screen 3: Multi-Modal Telemetry Correlator (/incidents/[id]/telemetry)
      │    ├── [TimeWindowController] (Time range picker, sync cursor)
      │    ├── [MetricsTimeSeriesChart] (P95 latency, 5xx error rate, DB pool exhaustion)
      │    ├── [LogStreamViewer] (Loki / fixture log events with regex highlighting)
      │    └── [TraceSpanWaterfall] (OTel trace span breakdown)
      │
      ├── Screen 4: LangGraph Agent Reasoning Visualizer (/incidents/[id]/investigation)
      │    ├── [AgentExecutionHeader] (Model identifier, run duration, token usage)
      │    ├── [ReasoningDAG] (Triage -> MetricCorrelator -> LogAnalyzer -> DiffMatcher -> Proposal)
      │    └── [StepTimeline] (Expandable execution steps, evidence citations)
      │
      ├── Screen 5: Simulated Remediation & Diff Studio (/incidents/[id]/remediation)
      │    ├── [RemediationPlanOverview] (Action type: Rollback, Risk rating: Low, Target service)
      │    ├── [UnifiedDiffViewer] (Side-by-side / inline git diff preview)
      │    ├── [SimulationTerminal] (Step-by-step virtual terminal playback)
      │    └── [ActionGatePanel] (Approve / Reject buttons; disabled for Viewer role)
      │
      ├── Screen 6: Service Dependency Topology & Blast Radius (/services)
      │    ├── [ServiceTopologyGraph] (Nodes: services, Edges: RPC / DB calls)
      │    ├── [BlastRadiusCalculator] (Upstream / downstream impact scoring)
      │    └── [ServiceHealthList] (Tier, status, latency)
      │
      ├── Screen 7: Background Job Queue Live Inspector (/jobs)
      │    ├── [QueueMetricsSummary] (Queued, Claimed, Completed, Failed, Avg Lease)
      │    └── [JobQueueTable] (ID, Type, Status, Attempts, WorkerId, LeaseTimer, PayloadModal)
      │
      ├── Screen 8: Append-Only Security Audit Trail Ledger (/audit)
      │    ├── [AuditLogFilterBar] (Action, Actor, Resource)
      │    └── [AuditLogTable] (Timestamp, Action, ActorRole, ResourceId, IntegrityPill)
      │
      ├── Screen 9: Scenario Switcher & Synthetic Injector (Modal / Dialog)
      │    ├── [ScenarioCardList] (Bad Deployment, Memory Leak, Cascading Timeout)
      │    └── [ChaosTriggerControls] (Inject scenario, Reset to clean baseline)
      │
      └── Screen 10: System Health, Profile & Render Wake State (/settings or Modal)
           ├── [ProfileEnvironmentCard] (Profile details, spending ceiling check)
           ├── [HealthProbeGrid] (NestJS API, PostgreSQL, Upstash/Redis, Loki, OTel)
           └── [ColdStartDiagnosticView] (Latency waterfall, wake progress bar)
```

---

## 5. State Management & Data Fetching Architecture

### 5.1 URL-First State Architecture
To enable shareable links, consistent browser history navigation, and deterministic refresh behavior, all filtering, pagination, and active modal selections are synchronized with URL search parameters:
- `?severity=critical&status=investigating`
- `?window=15m`
- `?tab=telemetry`

### 5.2 Server Action & REST Contract Integration
- Data fetching occurs via a strongly typed API client configured with `@sentinelops/contracts`.
- Direct consumption of typed schemas:
  - `IncidentDetail`, `CreateIncidentDto`, `UpdateIncidentDto` from `packages/contracts/src/incidents.ts`.
  - `JobRecord`, `EnqueueJobDto` from `packages/contracts/src/jobs.ts`.
  - `TelemetryEvent`, `SourceMappingCandidate` from `packages/contracts/src/telemetry.ts`.
  - `AuditEvent`, `CreateAuditEventDto` from `packages/contracts/src/audit.ts`.
  - `ApiErrorResponse` (RFC 7807) from `packages/contracts/src/api-error.ts`.

### 5.3 Optimistic Concurrency Control (Version 409 Handling)
When an incident is modified:
1. The client sends the current `version: number`.
2. If another user or background job has updated the record, the NestJS API returns `409 Conflict`.
3. The UI catches this response via the RFC 7807 error boundary and renders an inline notification:
   > *"This incident was updated by another process. Please review changes before reapplying."*
   Accompanied by a one-click **"Reload Latest"** button that refreshes server state without destroying pending drafts.

### 5.4 Role-Based UI Gating
The UI inspects the user's active session role (`admin`, `operator`, `viewer`):
- **Viewer Role (Default Public Mode in Profile H):**
  - "Simulate Remediation" and "Approve Remediation" buttons are rendered in a disabled state with a tooltip: `"Action restricted to Operator / Admin roles in live demonstration mode"`.
  - Chaos injection buttons in Screen 9 trigger a read-only scenario inspection mode.
- **Operator / Admin Roles:**
  - Full simulation triggering, diff inspection, and simulated approval enabled.

### 5.5 Render Cold-Start Radar Indicator
In Profile H (Hosted Public Portfolio on Render Free Tier), the API instance sleeps after 15 minutes of inactivity:
- On initial load, the frontend issues a lightweight ping to `/health/ping`.
- If the ping takes longer than 2.5 seconds or fails, the UI activates the **ColdStartRadar** component:
  - Displays a subtle, pulsing circular radar badge in the top-right header: `Waking backend container (est. ~40s)...`
  - Polls `/health/ping` every 5 seconds with exponential backoff.
  - Upon successful response, smoothly transitions the radar to green (`Connected — Profile H`) and reveals live data.

---

## 6. Design System Tokens & WCAG 2.1 AA Compliance

### 6.1 Color Palette & Contrast Ratios
Designed specifically for mission-critical operations consoles, the color tokens meet or exceed WCAG 2.1 AA requirements (minimum 4.5:1 for normal text, 3:1 for UI controls):

```css
:root {
  /* Surfaces */
  --surface-base: #090d16;        /* Deep obsidian console background */
  --surface-elevated: #111726;    /* Card and table surface */
  --surface-overlay: #1a2238;     /* Modals, drawers, and popovers */
  --surface-border: #242f4d;      /* Subtle structural dividing lines */

  /* Text & Foreground */
  --text-primary: #f0f4fc;        /* 15.2:1 contrast against base (Exceeds AAA) */
  --text-secondary: #94a3b8;      /* 6.8:1 contrast against base (Exceeds AA) */
  --text-muted: #718096;          /* 4.84:1 contrast against base (Exceeds AA) */

  /* Semantic Severity & Status Tokens */
  --severity-critical: #ef4444;   /* Crimson - Critical incidents */
  --severity-high: #f97316;       /* Orange - High priority */
  --severity-medium: #eab308;     /* Amber - Medium priority */
  --severity-low: #3b82f6;        /* Blue - Low priority */

  --status-investigating: #a855f7;/* Purple - Active investigation */
  --status-identified: #06b6d4;   /* Cyan - Root cause found */
  --status-mitigating: #f59e0b;   /* Amber - Mitigating / Simulating */
  --status-resolved: #10b981;     /* Emerald - Mitigated & Stable */

  /* Synthetic Fixture Indicator */
  --badge-fixture-bg: #1e1b4b;    /* Dark indigo backdrop */
  --badge-fixture-text: #a5b4fc;  /* Bright lavender text (8.1:1 contrast) */
  --badge-fixture-border: #4338ca;/* Indigo border */
}
```

### 6.2 Typography Scales
- **Headings & Navigation:** Inter / Geist Sans (`font-sans`), weights 500/600/700, geometric clarity.
- **Telemetry, Code, Diffs, Terminal & Hash Digests:** JetBrains Mono / Geist Mono (`font-mono`), tabular numerals enabled (`font-variant-numeric: tabular-nums`) to ensure strict columnar alignment in job tables, metrics, and timestamps.

### 6.3 Accessibility & Focus Management
- Interactive elements feature high-visibility focus rings: `focus-visible:outline-2 focus-visible:outline-indigo-500 focus-visible:outline-offset-2`.
- All icons (Lucide React) contain `aria-hidden="true"` and are paired with visible text or `aria-label` tags.
- Data tables use semantic HTML (`<table>`, `<thead>`, `<tbody>`, `<th> scope="col"`) with ARIA sort attributes.

---

## 7. Profile Differentiation & Fixture Integrity

The frontend adapts cleanly across all three execution profiles without code branching:

| Feature / UI Element | Profile H (Hosted Portfolio) | Profile L (Local Docker Compose) | Profile E (EC2 Proof) |
|---|---|---|---|
| **Incident Data Source** | Synthetic Supabase rows / Fixtures | Local PostgreSQL database | Local/EC2 PostgreSQL database |
| **Fixture Pill Display** | `[SYNTHETIC SCENARIO]` badge rendered | Hidden on live generated telemetry | Rendered based on `isFixture` flag |
| **Cold-Start Indicator** | Active (handles Render free wake) | Inactive (local backend always instant) | Inactive (EC2 instance active) |
| **Simulated Remediation** | Locked to `simulate`; dry-run diff | Locked to `simulate`; local container run | Locked to `simulate`; dry-run sandbox |
| **Worker Live Telemetry** | Polling simulated job status | Real PostgreSQL `SKIP LOCKED` worker | Real PostgreSQL `SKIP LOCKED` worker |
| **Viewer Permissions** | Public viewer mode (read-only) | Full operator role enabled | Full operator role enabled |

---

## 8. Summary & Next Steps

This specification establishes the UI/UX architecture, component hierarchy, design system tokens, and contract integration models for SentinelOps. It provides a complete blueprint for subsequent implementation of the Next.js application in `apps/web/`.
