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

