# SentinelOps — Engineering Evidence & Proof Inventory

> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Status:** Foundation Specification  
> **Owning Workstream:** `product-journey`  
> **Traceability:** Spec §24, §25, Appendix N, v4.0 Proof Strategy  

---

## 1. Evidence Strategy & Redaction Principles

SentinelOps treats verification evidence as a first-class engineering deliverable. Because free-tier hosted cloud resources (Render/Supabase) spin down or expire, the project maintains an immutable, sanitized proof package so the platform remains defensible and verifiable at all times:

1. **Zero-Secret Guarantee:** No raw API keys, bearer tokens, database passwords, or personal identifying data may appear in screenshots, test logs, or recordings.
2. **Traceable Commit Hashes:** Every evidence artifact is pegged to an immutable Git commit SHA and execution profile (`hosted_fixture`, `local_compose`, `CI`).
3. **Reproducibility:** All visual and performance proof items map to reproducible Playwright scripts or automated test runners.

---

## 2. Evidence Inventory Master Ledger

| Evidence ID | Category | Deliverable Artifact | Owning Teammate | Verified Profile |
|---|---|---|---|---|
| **EV-001** | Test Evidence | Automated governance verification test report (5/5 suites passing) | Sai Krishnaa | Local / CI |
| **EV-002** | Test Evidence | Frontend contract conformance & schema compatibility test report | Shylesh Kumar | Local / CI |
| **EV-003** | Visual Screenshot | Operations Overview screen with active `INC-0001` and metrics sparkline | Shylesh Kumar | Profile H / Hosted |
| **EV-004** | Visual Screenshot | Incident Workspace with LangGraph investigation hypothesis & code citation | Shylesh Kumar | Profile H / Hosted |
| **EV-005** | Visual Screenshot | Remediation Review Panel showing simulated execution badge & role gate | Shylesh Kumar | Profile H / Hosted |
| **EV-006** | Visual Screenshot | Render Free "Backend waking up" cold-start loading banner | Shylesh Kumar | Profile H / Hosted |
| **EV-007** | Accessibility Audit | Google Lighthouse score report (≥95 Accessibility, ≥90 Performance) | Shylesh Kumar | Profile H / Hosted |
| **EV-008** | Accessibility Audit | Automated Axe-Core / WCAG AA contrast check logs | Shylesh Kumar | Local / CI |
| **EV-009** | Video Recording | **Video A:** Hosted Portfolio Walkthrough (8–15 min) | Shylesh Kumar | Profile H / Hosted |
| **EV-010** | Video Recording | **Video B:** Local Engineering Verification & Recovery Drill (20–40 min) | Sai Krishnaa | Profile L / Compose |
| **EV-011** | Report Artifact | Exported Markdown & PDF incident post-mortem report for `INC-0001` | Shylesh Kumar | Profile H / Hosted |

---

## 3. Video Walkthrough Storyboards

### Video A: Hosted Portfolio Demonstration (8–15 Minutes)
- **Target Audience:** Technical Recruiters, Engineering Managers, and External Evaluators.
- **Presenter:** Shylesh Kumar (Frontend Lead) & Sai Krishnaa (Backend Lead).
- **Chapter Breakdown:**
  1. `00:00 - 01:30`: Problem statement (why chatbot log-pasting fails; repository-aware architecture).
  2. `01:30 - 03:00`: Live hosted URL verification (Vercel + Render + Supabase) & deployment commit SHA.
  3. `03:00 - 05:00`: Public Viewer login & Triggering synthetic scenario `bad-deployment`.
  4. `05:00 - 07:30`: Exploring telemetry timeline, metric correlation, and deterministic AI investigation hypotheses.
  5. `07:30 - 09:30`: Inspecting code location window at exact immutable GitHub commit SHA (`checkout-service/src/db.ts:42`).
  6. `09:30 - 11:30`: Simulated remediation proposal review and Viewer-role protection gate demonstration.
  7. `11:30 - 13:00`: One-click incident post-mortem report generation and markdown export.
  8. `13:00 - 14:30`: Summary of free-tier architecture, safeguards, and portfolio links.

### Video B: Engineering Verification & Worker Recovery (20–40 Minutes)
- **Target Audience:** Systems Engineers, DevOps Reviewers, and Architects.
- **Presenter:** Sai Krishnaa (Backend Lead).
- **Chapter Breakdown:**
  1. `00:00 - 05:00`: Clean checkout, environment template review, Docker Compose boot.
  2. `05:00 - 12:00`: Database migrations, RLS tenant isolation tests, and authentication verification.
  3. `12:00 - 20:00`: PostgreSQL durable queue (`FOR UPDATE SKIP LOCKED`) crash recovery and lease reclaim test.
  4. `20:00 - 28:00`: GitHub App webhook HMAC-SHA256 signature positive and negative security tests.
  5. `28:00 - 35:00`: Full test suite run (unit, integration, security, and Playwright E2E).
  6. `35:00 - 40:00`: Teardown runbook and proof manifest checksum generation.

---

## 4. Manifest Integration (`proof/manifest.json`)

All generated screenshots, lighthouse audits, and test logs are stored in `proof/` and tracked in `proof/manifest.json` with:
- SHA-256 content checksum.
- Execution timestamp in UTC ISO-8601.
- Target execution profile (`hosted_fixture`, `local_compose`).
- Associated test ID and verifying teammate.

