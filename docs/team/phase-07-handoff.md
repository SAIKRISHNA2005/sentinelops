# Team Handoff: Evidence Correlation, Read-Only Source Lookup & Diagnostics

> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Recipient:** Shylesh Kumar (Frontend & Product Lead)  
> **Topic:** Evidence Correlation Engine, Exact-SHA GitHub Source Lookup, Allowlisted Telemetry Templates, Deterministic Diagnostics, and Shared Contracts  

---

## 1. Overview of Delivered Scope

Sai Krishnaa has implemented and verified the backend multi-signal evidence correlation service, read-only exact-SHA source snippet resolution, allowlisted query builders, deterministic diagnostics, and REST API controllers.

### Key Capabilities Implemented:
1. **Explainable Multi-Signal Scoring Engine (Spec Appendix F.3 & §14):**
   - Implemented composite correlation formula strictly summing to 1.0:
     $$\text{Score} = 0.40 \times \text{TimeProximity} + 0.25 \times \text{ServiceRelationship} + 0.20 \times \text{Severity} + 0.15 \times \text{SignatureNovelty}$$
   - Explicit guardrail: Deployments are marked as `correlation` only and annotated with:
     *`Correlation only: Temporal proximity does NOT prove causal responsibility.`*
2. **Error Normalization & 12-Hex SHA-1 Signature Grouping (Spec Appendix F.2):**
   - High-performance regex normalization stripping UUIDs, ISO/Epoch timestamps, IP addresses, file paths, quoted strings, hex addresses, and numbers/units (`[UUID]`, `[TIMESTAMP]`, `[IP]`, `[PATH]`, `[STR]`, `[HEX]`, `[NUM]`).
   - Generates deterministic 12-hex SHA-1 signature hashes:
     `crypto.createHash('sha1').update(type + '|' + normalizedMsg).digest('hex').slice(0, 12)`
   - Groups repeating log entries by `service + signature`, tracking occurrence counts, time spans, and raw examples.
3. **Allowlisted PromQL & Escaped LogQL Templates (Spec Appendix E.3, E.4):**
   - Bounded PromQL query builder supporting allowlisted metrics: `error_rate`, `latency_p95`, `request_rate`, `dependency_failure_rate`, `dependency_latency_p95`, and `queue_depth`.
   - LogQL builder with character escaping, 100-character filter limits, 60-minute time caps, and 500-row limits.
4. **Read-Only Exact-SHA GitHub Source Lookup:**
   - Enforces full 40-character commit SHAs.
   - Sanitizes and blocks path traversal attempts (`..`, leading slashes, drive letters).
   - Extracts a bounded window around the target line (`line ± windowSize`, capped at 50 lines maximum).
   - Enforces a 100 KB maximum file size limit.
   - Gracefully returns typed `SourceUnavailable` with reason (`missing_mapping`, `mismatched_commit`, `missing_file`, `frame_out_of_bounds`, etc.).
5. **Deterministic Diagnostics Engine (5 Scenarios, No AI):**
   - Evaluates the 5 canonical scenarios: Error Spike After Deployment, Downstream Dependency Failure, Database Connection Pool Exhaustion, Transient Burst Recovery, and Insufficient Evidence.
   - Provides recommended actions, suspected causes, confidence ratings, and data quality flags.
6. **`EvidenceSource` Abstraction (Appendix N.1):**
   - `FixtureEvidenceSource`: Deterministic, rich fixture snapshots for Profile H (Hosted Public Demo).
   - `LiveEvidenceSource`: Live Prometheus & Loki queries for Profile L (Docker Compose) and Profile E (EC2).
   - Returns typed `SourceUnavailable` (never fabricated zeros or 500 crashes) when providers are offline.

---

## 2. Updated Shared Contracts (`@sentinelops/contracts`)

The contracts index (`packages/contracts/src/index.ts`) and evidence module (`packages/contracts/src/evidence.ts`) export the following types for Shylesh Kumar to consume in the Next.js UI:

```typescript
export interface EvidencePackage {
  incidentId: string;
  incidentNumber: string;
  serviceName: string;
  environment: string;
  timeWindow: {
    start: string;
    end: string;
  };
  items: EvidenceItem[];
  sourceBreakdown: {
    metricsCount: number;
    logsCount: number;
    deploymentsCount: number;
    sourceSnippetsCount: number;
  };
  diagnosticFinding: DeterministicDiagnosticFinding;
  generatedAt: string;
}

export interface EvidenceItem {
  id: string;
  incidentId: string;
  source: 'metrics' | 'logs' | 'traces' | 'deployments' | 'github_source';
  title: string;
  summary: string;
  timestamp: string;
  signature?: string;
  score: number;
  scoreComponents: ScoreComponents;
  confidence: 'high' | 'medium' | 'low';
  correlationVsCausation: 'correlated' | 'coincidental' | 'suspected_trigger';
  correlationNotice?: string;
  payload: Record<string, unknown>;
}

export interface ScoreComponents {
  timeProximity: number;
  serviceRelationship: number;
  severity: number;
  signatureNovelty: number;
  finalScore: number;
}

export interface SourceSnippet {
  repository: string;
  commitSha: string;
  filePath: string;
  targetLine: number;
  startLine: number;
  endLine: number;
  lines: Array<{
    lineNumber: number;
    content: string;
    isTarget: boolean;
  }>;
  retrievedAt: string;
  source: 'github_api' | 'local_fixture';
  confidence: 'exact_sha' | 'high' | 'approximate';
}

export interface SourceUnavailable {
  readonly status: 'unavailable';
  readonly reason:
    | 'missing_mapping'
    | 'mismatched_commit'
    | 'revoked_installation'
    | 'missing_file'
    | 'frame_out_of_bounds'
    | 'provider_unavailable'
    | 'provider_timeout'
    | 'rate_limited'
    | 'profile_fixture_mode';
  readonly source: string;
  readonly message: string;
  readonly timestamp: string;
  readonly limitations?: string;
}
```

---

## 3. REST API Endpoints Available for Frontend Integration

### 1. Incident Evidence Preview
- **Endpoint:** `POST /api/v1/incidents/:id/evidence-preview`
- **RBAC:** Requires role `responder` or `admin`. Role `viewer` receives HTTP 403 Forbidden.
- **Request Body (optional):**
  ```json
  {
    "serviceName": "checkout",
    "environment": "production",
    "incidentNumber": "INC-0001",
    "timeWindowMinutesBefore": 30,
    "timeWindowMinutesAfter": 30
  }
  ```
- **Response:** `200 OK` returning full `EvidencePackage`.

### 2. Service Metrics Query
- **Endpoint:** `GET /api/v1/services/:id/metrics`
- **Query Params:** `metricType` (`error_rate`, `latency_p95`, `request_rate`, `dependency_failure_rate`, `dependency_latency_p95`, `queue_depth`), `window` (`1m`, `5m`, `15m`, `1h`), `startTime`, `endTime`, `stepSeconds`.
- **Response:** `200 OK` returning `EvidenceMetricSeries` or `SourceUnavailable`.

### 3. Service Logs Query
- **Endpoint:** `GET /api/v1/services/:id/logs`
- **Query Params:** `level` (`error`, `warn`, `info`, `debug`), `textFilter`, `startTime`, `endTime`, `limit`.
- **Response:** `200 OK` returning `LogEntry[]` or `SourceUnavailable`.

### 4. Read-Only Exact-SHA Code Snippet Lookup
- **Endpoint:** `GET /api/v1/evidence/source-lookup`
- **Query Params:** `serviceName`, `commitSha`, `filePath`, `lineNumber`, `windowSize`.
- **Response:** `200 OK` returning `SourceSnippet` or `SourceUnavailable`.

---

## 4. Guidelines & Invariants for TM2 (Frontend UI Integration)

When implementing the Evidence Explorer, Code Location UI, and Profile Badges in Next.js:
1. **Explainable Score Breakdown:** Render the component cards (`timeProximity` 40%, `serviceRelationship` 25%, `severity` 20%, `signatureNovelty` 15%) so operators understand why an item ranked high.
2. **Correlation Warning Badge:** Whenever a deployment item is displayed, always render the amber correlation disclaimer badge (`correlationNotice`): *"Correlation only: Temporal proximity does NOT prove causal responsibility."*
3. **Degraded State Badges:** When `SourceUnavailable` is returned (`status === 'unavailable'`), render the typed badge (`provider_unavailable`, `missing_file`, etc.) along with the human-readable `limitations` explanation rather than a generic error toast or empty chart.
4. **Code Viewer Window:** Highlight `isTarget: true` in the snippet lines list.

---

## 5. Verification Evidence

- **Unit & Integration Suite:** `tests/evidence-correlation-verification.test.mjs` — 26/26 tests passing across 8 suites.
- **Repository Full Test Suite:** `powershell -ExecutionPolicy Bypass -File scripts/verify-phase.ps1` — 232/232 tests passing across 81 suites.
- **TypeScript & Next.js Build:** `pnpm build` completed with zero type errors.
- **Security & Hygiene Scan:** 220 source files scanned, zero secrets found, strict `.gitignore` preserved.

---

## 6. Frontend Implementation & Verification (Shylesh Kumar)

> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Recipient:** Sai Krishnaa (Backend & Platform Lead)  
> **Topic:** Evidence Explorer, Monospace Code Location Inspector, Source Confidence Badges, Profile Badges & Triage Integration  

### Implemented Frontend Scope:
1. **Multi-Signal Evidence Explorer (`apps/web/components/evidence/EvidenceExplorer.tsx`):**
   - Correlated signals console rendering telemetry across metrics, logs, deployments, and GitHub code snippets.
   - Filter tabs: All Signals, Metrics, Logs & Signatures, Deployments, Source Locations with item counts and time window badges.
   - **Mandatory Correlation Warning:** Explicit amber banner on deployment evidence items:
     *`Correlation only: Temporal proximity does NOT prove causal responsibility.`*
   - **Explainable 4-Part Scoring Breakdown Drawer:** Interactive expandable panel detailing:
     - Time Proximity (40%)
     - Topology Match (25%)
     - Severity Level (20%)
     - Signature Novelty (15%)
   - **Deterministic Diagnostic Finding Card:** Displays rule-based findings (suspected cause, recommended remediation action, confidence percentage, data quality flags).
2. **Bounded Code Location Inspector (`apps/web/components/evidence/CodeLocationViewer.tsx`):**
   - Monospace snippet viewer bounded to 50 lines maximum around `targetLine`.
   - Line numbers, active stack frame highlight (`▶`), copyable commit SHA, and exact revision verification badge.
3. **Source Confidence & Profile Badges (`ConfidenceBadge.tsx`, `ProfileBadge.tsx`):**
   - ConfidenceBadge supporting `exact_sha`, `high`, `approximate`, and `low` with score percentages and accessible ARIA attributes.
   - ProfileBadge rendering `[PROFILE H: HOSTED FIXTURE]`, `[PROFILE L: DOCKER COMPOSE]`, or `[PROFILE E: EC2 LIVE PROOF]`.
4. **Degraded State Transparency Card (`SourceUnavailableCard.tsx`):**
   - Renders typed unavailable reasons (`provider_unavailable`, `provider_timeout`, `missing_file`, `frame_out_of_bounds`, etc.) with clear design boundary explanations rather than blank cards or false zeroes.
5. **ApiClient Integration (`apps/web/lib/api-client.ts`):**
   - Added `previewIncidentEvidence()`, `getServiceMetrics()`, `getServiceLogs()`, and `lookupSourceSnippet()`.
6. **Incident Workspace Integration (`apps/web/app/incidents/[id]/page.tsx`):**
   - Mounted `EvidenceExplorer` with interactive source snippet inspection modal, evidence refresh trigger, and pre-seeded `FALLBACK_EVIDENCE_PACKAGE` for Profile H resilience.

### Verification Evidence:
- **Component & Integration Suite:** `tests/frontend-evidence-explorer-verification.test.mjs` — 11/11 tests passing across 6 suites.
- **Repository Full Test Suite:** `powershell -ExecutionPolicy Bypass -File scripts/verify-phase.ps1` — 243/243 tests passing across 87 suites.
- **Production Build:** `pnpm build` verified clean (exit code 0; 7 static/dynamic routes generated).
- **Security & Hygiene Scan:** 228 source files scanned, zero secrets found, strict `.gitignore` preserved.

