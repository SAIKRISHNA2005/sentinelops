# Team Handoff: AI Investigation Engine, Provider Router & Typed Contracts

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** Bounded LangGraph Investigation Engine, Multi-Provider Router, Tool Registry, Declarative Skills & REST Endpoints  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend AI provider layer, multi-provider router, redaction pipeline, allowlisted tool registry, agent identity model, bounded investigation graph, and evaluation harness.

### Key Capabilities Implemented:
1. **LlmProviderRouter with Circuit Breakers (Spec §11.1, §11.3):**
   - Implements router priority: OpenRouter (`google/gemini-2.5-flash` or env model) $\to$ MockProvider $\to$ Deterministic Rules Engine.
   - Circuit breakers: Auth errors (401/403) trip instant cooldown with zero retries; Rate limits (429) and timeouts trigger bounded retries ($n \le 2$).
2. **Redaction Pipeline & Injection Defense (Spec §11.2, Appendix F.1):**
   - Applies deep redaction of credentials, tokens, and PII before any model transmission.
   - Enforces `LLM_EXTERNAL_DATA_ENABLED=false` by default, protecting data privacy.
   - Neutralizes prompt injection commands in raw logs (`[INJECTION_NEUTRALIZED]`).
3. **Allowlisted Tool Registry (`packages/agent-runtime`):**
   - Strictly enforces allowlisted tools (`get_incident_context`, `query_service_logs`, `get_service_metrics`, `get_recent_deployments`, `get_dependency_health`, `search_runbooks`, `find_similar_incidents`, `create_hypothesis`, `propose_remediation`).
   - Anti-SQL and anti-shell execution guards; public `viewer` role blocked from mutating tools.
4. **Bounded Exact-SHA GitHub Source Adapter:**
   - Validates 40-character commit SHAs, relative paths, and line windows capped at 50 lines.
   - Rejects path traversal (`..`, absolute paths, drive letters).
5. **Agent Identity & Capability Model (Appendix O.3):**
   - Manages agent identities (`sentinel-investigator`) and per-tool capability limits.
   - Anti-Self-Approval Guard: AI agents cannot approve their own remediation proposals.
6. **Bounded LangGraph Investigation Graph:**
   - Enforces bounded cycles ($n \le 8$ tool calls, 120s timeout).
   - Validates every cited evidence ID against stored evidence items; strips hallucinated IDs.
   - Deterministic Fallback: Generates complete, evidence-backed reports with zero external provider keys when AI is unconfigured or offline.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

Shylesh Kumar can import the following typed contracts from `@sentinelops/contracts`:

```typescript
export interface InvestigationReport {
  investigationId: string;
  incidentId: string;
  incidentNumber: string;
  serviceName: string;
  status: 'complete' | 'partial' | 'inconclusive';
  aiStatus: 'ready' | 'analyzing' | 'degraded' | 'unavailable';
  providerUsed: string;
  modelUsed: string;
  durationMs: number;
  summary: string;
  hypotheses: Hypothesis[];
  primaryHypothesis?: Hypothesis;
  citedEvidenceIds: string[];
  unsupportedEvidenceIds?: string[];
  limitations: string[];
  recommendedActions: string[];
  generatedAt: string;
}

export interface Hypothesis {
  id: string;
  investigationId: string;
  title: string;
  confidenceScore: number; // 0.00 to 1.00 (ranking score, NOT a calibrated probability)
  confidenceLabel: 'high' | 'medium' | 'low';
  status: 'candidate' | 'validated' | 'refuted';
  reasoning: string;
  evidenceIds: string[];
  counterEvidenceIds: string[];
  nextChecks: string[];
  suspectedTrigger?: string;
  recommendedAction?: string;
}

export interface ProviderConfigStatus {
  id: string;
  name: string;
  status: 'configured' | 'misconfigured' | 'disabled';
  healthy: boolean;
  modelId: string;
  lastSuccessAt?: string;
  failureCount: number;
  cooldownUntil?: string;
}
```

---

## 3. REST API Endpoints Available for Frontend Integration

### 1. Launch Automated Investigation
- **Endpoint:** `POST /api/v1/incidents/:id/investigations`
- **RBAC:** Requires role `responder` or `admin`. Role `viewer` receives HTTP 403 Forbidden.
- **Request Body (optional):**
  ```json
  {
    "evidencePackage": { ... }
  }
  ```
- **Response:** `201 Created` returning `StoredInvestigation`.

### 2. Get Investigation Details & Report
- **Endpoint:** `GET /api/v1/investigations/:id`
- **Response:** `200 OK` returning `StoredInvestigation` with full `InvestigationReport` and event history.

### 3. Provider Configuration Status
- **Endpoint:** `GET /api/v1/settings/providers`
- **RBAC:** Requires role `responder` or `admin`.
- **Response:** `200 OK` returning sanitized provider health and circuit breaker status (zero secrets exposed).

---

## 4. UI/UX Guidelines for Shylesh Kumar (Frontend Integration)

1. **Subjective Ranking Semantics:** Confidence scores are relative ranking indicators, not statistical probabilities. In the UI, display confidence badges (`HIGH CONFIDENCE`, `MEDIUM`, `LOW`) alongside the numerical percentage.
2. **Inconclusive State Transparency:** When `report.status === 'inconclusive'`, render an amber/slate diagnostic banner highlighting `limitations` and `nextChecks` rather than showing empty cards.
3. **Deterministic Fallback Label:** If `report.aiStatus === 'unavailable'`, display a badge indicating `[DETERMINISTIC FALLBACK: RULE-BASED]` to ensure honest labeling for Profile H users.
4. **Viewer Guard:** Disable the "Launch Investigation" button when logged in as a Viewer.

---

## 5. Shylesh Kumar (Frontend Lead) Delivered Scope & Verification

Shylesh Kumar has implemented and verified the frontend UI for launching, tracking, and exploring AI-augmented investigations, along with hypothesis explanation cards and provider health governance.

### Delivered Components:
1. **`InvestigationLauncher.tsx` (`apps/web/components/investigation/`):**
   - Action-gated launch control (disabled for public `viewer` role with explanatory tooltip).
   - Confirmation modal displaying bounds ($n \le 8$ tool calls, 120s timeout, PII redaction, citation validation).
2. **`InvestigationProgressStepper.tsx` (`apps/web/components/investigation/`):**
   - 4-stage visual pipeline (`Ingest Context`, `Correlate Signals`, `Formulate Hypotheses`, `Ground & Propose`).
   - Accessible ARIA live region (`aria-live="polite"`), radar ping for active steps, and degraded/unavailable notices.
3. **`HypothesisCard.tsx` (`apps/web/components/investigation/`):**
   - Rich collapsible card rendering status badges (`VALIDATED HYPOTHESIS`, `CANDIDATE`, `REFUTED`).
   - Primary hypothesis callout (`★ PRIMARY ROOT CAUSE`) with glowing emerald border.
   - Confidence pill with explicit tooltip: *"Subjective ranking score. NOT a calibrated statistical probability."*
   - Suspected trigger box, recommended action box, and grounded evidence pills (`📎`) with clickable links.
   - Refuting / counter-evidence callout and suggested next verification checks list.
4. **`InvestigationResultsView.tsx` (`apps/web/components/investigation/`):**
   - Full console view rendering executive summary, primary root cause, collapsible alternate hypotheses, and remediation steps.
   - Truthful labels: `[DETERMINISTIC FALLBACK: RULE-BASED]` and `[SYNTHETIC INVESTIGATION]`.
   - Inconclusive state diagnostic warning banner and hallucination stripper alert when ungrounded citations are stripped.
5. **`ProviderStatusBanner.tsx` (`apps/web/components/investigation/`):**
   - Sanitized provider health and circuit breaker status drawer (zero secrets/keys exposed).
6. **`ApiClient` Extensions & Fallbacks (`apps/web/lib/api-client.ts`, `investigation-fixtures.ts`):**
   - Added `launchInvestigation()`, `getInvestigation()`, `getProviderSettings()`.
   - Provided deterministic offline fallback fixtures for all canonical scenarios (Profile H resilience).
7. **Incident Detail Page Integration (`apps/web/app/incidents/[id]/page.tsx`):**
   - Mounted the AI Investigation Workspace seamlessly alongside the Affected Topology and Evidence Explorer.
8. **Automated Verification:**
   - Dedicated suite `tests/frontend-investigation-verification.test.mjs`: 14/14 tests passed.
   - Monorepo baseline: **280/280 tests passed across 104 suites**; zero secrets detected across 277 files.
