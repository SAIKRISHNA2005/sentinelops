# Post-Incident Reports & Secure Evidence Export — Integration Handoff

> **Traceability:** Spec §6 Feature 10, Appendix K, Appendix N.9, §8, §9, §24.2  
> **Authors:** Sai Krishnaa (Backend & Infrastructure Lead)  
> **Audience:** Shylesh Kumar (Frontend & Product Lead)  

---

## 1. Overview & Backend Deliverables

This handoff details the backend deliverables completed by **Sai Krishnaa** for post-incident report generation, export formatting, pagination, and secure evidence downloads.

### Completed Artifacts
1. **Database Migration:** [`database/migrations/009_incident_reports_and_evidence_export.sql`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/database/migrations/009_incident_reports_and_evidence_export.sql)
   - Table `reports` with `incident_id`, immutable `version`, `status` (`draft | final | archived`), `generated_json`, and `narrative_markdown`.
2. **Typed Contracts:** [`packages/contracts/src/reports.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/src/reports.ts)
   - Canonical `IncidentReportData` matching Spec Appendix K, `ReportRecord`, `UpdateReportNarrativeDto`, `PaginatedResponse<T>`, `PaginationMeta`, and `EvidenceDownloadPackage`.
3. **Canonical Fixture:** [`packages/contracts/src/fixtures/report-canonical.fixture.json`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/packages/contracts/src/fixtures/report-canonical.fixture.json)
   - Ready-to-use canonical fixture for `INC-0001` matching Appendix K shape.
4. **Domain Services & Controllers:**
   - [`ReportBuilderService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/reports/report-builder.service.ts): Fact synthesizer, Markdown generator, and narrative immutability guard.
   - [`ReportsService`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/reports/reports.service.ts): Report generation, pagination engine, optimistic locking, and evidence sanitization.
   - [`ReportsController`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/services/api/src/reports/reports.controller.ts): REST endpoints with RBAC enforcement.
5. **Durable Job Integration:** Registered `report_generation` job handler on PostgreSQL queue.

---

## 2. API Contract & Endpoint Signatures

### 2.1 Export Incident Report
```http
GET /api/v1/incidents/:id/report?format=json|md
```
- **Query Parameter:** `format` (`json` or `md`, defaults to `json`).
- **Response Headers:**
  - `Content-Type: application/json; charset=utf-8` OR `text/markdown; charset=utf-8`
  - `Content-Disposition: attachment; filename="<INC-NUMBER>-report.<json|md>"`
- **Access:** Public read-only for Viewer role (with synthetic disclosure banner).

### 2.2 Generate Incident Report
```http
POST /api/v1/incidents/:id/reports/generate
Headers:
  x-user-role: responder | admin
```
- **Access:** Responder or Admin only (`viewer` role receives `HTTP 403 Forbidden`).
- **Returns:** Newly generated `ReportRecord` (`status: 'draft'`, `version: 1`).

### 2.3 List Reports with Pagination
```http
GET /api/v1/reports?status=draft|final&incidentId=<id>&page=1&limit=20
```
- **Returns:**
  ```json
  {
    "data": [ /* Array of ReportRecord */ ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
  ```

### 2.4 Update Report Narrative (Optimistic Locking)
```http
PUT /api/v1/reports/:id
Headers:
  x-user-role: responder | admin
Body:
{
  "version": 1, // REQUIRED: Current version for optimistic locking
  "executiveSummary": "Refined executive summary text",
  "impact": "Refined impact text",
  "resolution": "Updated resolution text",
  "followUps": ["Action item 1", "Action item 2"],
  "limitations": ["Data gap note"],
  "rootCauseStatus": "confirmed",
  "status": "final"
}
```
- **Server Guardrail:** Modifies narrative commentary only; attempts to modify timeline, evidence IDs, or verification results are rejected. Stale version returns `HTTP 409 Conflict`.

### 2.5 Secure Evidence Download
```http
GET /api/v1/evidence/:id/download?format=json|raw
Headers:
  x-user-role: responder | admin
```
- **Access:** Responder or Admin only (`viewer` receives `HTTP 403 Forbidden`).
- **Path Traversal Protection:** Rejects directory traversal payloads (`..`, `/`, `\`, null bytes).

---

## 3. Frontend Integration Guidance for Shylesh Kumar

1. **Incident Workspace Report Tab:**
   - Display rendered Markdown report with section navigation.
   - Provide "Export JSON" and "Export Markdown" download buttons calling `GET /api/v1/incidents/:id/report?format=json|md`.
   - Show `SYNTHETIC DATA DISCLOSURE` badge prominently when `synthetic: true`.

2. **Report Editing UI (Responder/Admin Only):**
   - Editable fields: Executive Summary, Impact, Resolution, Root Cause Status, Action Items, and Report Status (`draft` vs `final`).
   - Disabled/Read-Only fields: Authoritative facts (Incident details, Timeline, Evaluated Hypotheses, Remediation Actions, and Verification metrics).
   - Pass the existing `version` in the payload; handle `409 Conflict` by prompting the user to refresh.

3. **Evidence Download Links:**
   - Provide direct download button for evidence items on the Evidence & Hypotheses cards.
   - For public Viewers, render disabled download button with tooltip: *"Raw evidence download restricted to authenticated Responders and Admins."*

4. **Pagination Controls:**
   - Bind pagination controls to `page` and `limit` query parameters with standard Previous/Next page buttons.



---

## 4. Frontend Implementation & Integration Evidence (Shylesh Kumar)

**Status:** COMPLETE  
**Lead:** Shylesh Kumar (Frontend & Product Lead)  
**Branch:** `feature/dashboard-reports-ui/shylesh`  
**Test Suite:** `tests/frontend-dashboard-reports-verification.test.mjs` (11 passing tests)

### Completed Frontend Artifacts
1. **Overview Dashboard Enhancements (`apps/web/app/page.tsx` & `apps/web/components/dashboard/`):**
   - [`TelemetryTrendCard.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/TelemetryTrendCard.tsx): Custom SVG time-series visualizer supporting `1h`, `6h`, `24h`, and `7d` windows with error-rate and latency percentiles, recovery ceilings, and explicit "telemetry metrics unavailable" fallback states (never artificial zeros).
   - [`SeverityBreakdownCard.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/SeverityBreakdownCard.tsx): Active incident distribution by severity (`SEV-1 Critical`, `SEV-2 High`, `SEV-3 Medium`, `SEV-4 Low`) with direct triage queue links.
   - [`DegradedServicesBoard.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/DegradedServicesBoard.tsx): Health indicators, P99 latencies, 5xx error rates, and active incident badges for `checkout-api`, `inventory-api`, and `notification-worker`.
   - [`RecentActivityFeed.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/dashboard/RecentActivityFeed.tsx): Correlated alert streams, CI/CD events, active investigations counter, and simulated remediation verification badges.
   - Prominent `[SYNTHETIC DATA]` disclosure banner and interactive simulation launcher ("Trigger Demo Incident Simulation").

2. **Incident Workspace Drilldown & Post-Incident Report Tab (`apps/web/app/incidents/[id]/page.tsx`):**
   - Integrated top-level Workspace Tabs: `All Sections`, `Topology & AI`, `Evidence Explorer`, `Remediation & Guardrails`, `Runbooks & Similarity`, `Timeline Journal`, and `Post-Incident Report (Appendix K)`.
   - Connected `ReportViewerCard` with live report generation, optimistic locking, and evidence package downloads.

3. **Post-Incident Report UI Components (`apps/web/components/reports/`):**
   - [`ReportViewerCard.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/reports/ReportViewerCard.tsx): Appendix K rendered report inspection view with Dual Export ("Export JSON" and "Export Markdown"), role-gated evidence package download, and role-gated narrative editor launcher.
   - [`ReportEditorModal.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/components/reports/ReportEditorModal.tsx): Live Markdown editor with preview, optimistic locking versioning (`version`), and disclaimers affirming authoritative facts (timeline, diagnostics, actions, verification) are immutable.
   - Dedicated reports repository page: [`apps/web/app/reports/page.tsx`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/app/reports/page.tsx) with pagination and status filters.

4. **Offline Fixtures & API Client (`apps/web/lib/`):**
   - Added canonical fixtures in [`report-fixtures.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/lib/report-fixtures.ts).
   - Implemented typed methods in [`api-client.ts`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/apps/web/lib/api-client.ts): `getIncidentReport`, `generateIncidentReport`, `listReports`, `getReportById`, `updateReportNarrative`, `downloadEvidence`.

5. **Verification & Build:**
   - Next.js production build: `pnpm --filter @sentinelops/web build` passed cleanly across all 10 routes.
   - Verification suite: `node --test tests/frontend-dashboard-reports-verification.test.mjs` passed (11/11 tests).
   - Monorepo full verification: `verify-phase.ps1` passed with 368 passing tests across 150 test suites and zero detected secrets.
