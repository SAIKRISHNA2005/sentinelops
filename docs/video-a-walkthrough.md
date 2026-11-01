# SentinelOps — Video A: Hosted Portfolio Demonstration Script & Walkthrough

> **Document Status:** Authoritative Recording Script & Visual Guide  
> **Traceability:** Spec §10, §24, §25, §32, Appendix O  
> **Presenter & Director:** Shylesh Kumar (Frontend & Product Lead)  
> **Technical Co-Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Demonstration Target:** Profile H (Hosted Public Portfolio)  
> **Live Production URL:** `https://sentinelops-black.vercel.app`  
> **Live Backend API:** `https://sentinelops-api-ug89.onrender.com`  

---

## 1. Production Specifications & Recording Guidelines

| Metric | Target Standard | Verification Check |
|---|---|---|
| **Target Runtime** | 10 to 14 Minutes | Scripted timing beats below |
| **Resolution & Frame Rate** | 1080p (1920x1080) @ 60 FPS | High-clarity terminal & console font rendering |
| **Audio Standard** | 48 kHz Stereo, Noise Suppressed | Clear, professional narration with zero background hiss |
| **Browser Environment** | Chrome (Clean Profile, Dark Theme) | 100% zoom, bookmarks hidden, full screen (F11) |
| **Theme Alignment** | SentinelOps High-Contrast Dark | WCAG 2.1 AA compliant semantic colors (`#090d16` base) |
| **Truthful Badging** | Visible in all scenes | `[SYNTHETIC SCENARIO]` and `[SIMULATION ONLY]` pills |

---

## 2. Master Storyboard & Scene-by-Scene Script

```
00:00 ─── 01:30   Scene 1: Problem Statement & Autonomous Reliability Architecture
01:30 ─── 03:00   Scene 2: Live Cloud Footprint & Deployment Revision Verifications
03:00 ─── 05:00   Scene 3: Public Viewer Persona & Scenario Trigger (INC-0001)
05:00 ─── 07:30   Scene 4: Telemetry Correlation & Bounded LangGraph Investigation
07:30 ─── 09:30   Scene 5: Immutable Exact-SHA Code Inspection Window
09:30 ─── 11:30   Scene 6: Remediation Safety Boundary & Public Viewer Protection Gate
11:30 ─── 13:00   Scene 7: Post-Mortem Report Generation & Markdown Export
13:00 ─── 14:15   Scene 8: Architectural Rigor, Test Evidence & Free-Tier Retrospective
```

---

### Scene 1: Problem Statement & Architectural Vision (00:00 – 01:30)

- **Visual:** Split screen showing a generic LLM chat interface pasting a raw stack trace with hallucinated explanations, transitioning to the SentinelOps Architecture Topology.
- **Narrator (Shylesh Kumar):**
  > "Welcome to SentinelOps. When complex microservices suffer production outages, modern engineering teams face an acute dilemma. Pasting thousands of unredacted log lines into generic AI chatbots exposes sensitive credentials, overflows context windows, and produces plausible hallucinations with invented line numbers.
  > 
  > SentinelOps is built on a fundamentally different thesis: Autonomous Reliability Engineering requires deterministic data boundaries, immutable repository context, and strictly simulated guardrails. 
  > 
  > In this video, we demonstrate our live, hosted Profile H deployment running on permanent free tiers across Vercel, Render, Supabase, and Upstash, with zero cloud expenditure."

---

### Scene 2: Live Cloud Footprint & Deployment Revision (01:30 – 03:00)

- **Visual:** Browser showing `https://sentinelops-black.vercel.app`. Open Developer Tools Network tab, highlight the console footer displaying the active deployment Git commit SHA and the live Render API connection.
- **Action:**
  1. Show URL bar: `https://sentinelops-black.vercel.app`.
  2. Point cursor to bottom right footer: `Deployment: git-commit-sha | Profile: Profile H (Hosted) | API: Connected`.
  3. Ping Render health probe: `GET https://sentinelops-api-ug89.onrender.com/health/ping` returning `profile: "hosted_fixture"`.
- **Narrator (Shylesh Kumar):**
  > "Here is our live production frontend deployed on Vercel's global edge network. Notice the footer: every build is cryptographically tied to our latest integrated GitHub commit. 
  > 
  > Notice also our live backend connection to Render. Under Profile H, our containerized NestJS API runs on Render's free tier. If the container was idle, our built-in `ColdStartRadar` component monitors the 45-second spin-up transparently, ensuring the user experience never crashes. Behind the scenes, PostgreSQL is our authoritative source of truth in Supabase, and Upstash handles rate limiting with Redis."

---

### Scene 3: Public Viewer Persona & Scenario Trigger (03:00 – 05:00)

- **Visual:** Navigate to `/login`. Show pre-configured quick demo personas: `Viewer`, `Responder`, and `Admin`. Select `Viewer`.
- **Action:**
  1. Click **Demo Login as Viewer (`viewer@sentinelops.test`)**.
  2. Arrive at Incident Dashboard `/incidents`.
  3. Highlight the prominent banner: `[SYNTHETIC DEMO ENVIRONMENT — SIMULATED REMEDIATION ONLY]`.
  4. Select active scenario: `INC-0001: Connection Pool Exhaustion after Deploy v2.4.1`.
- **Narrator (Shylesh Kumar):**
  > "For public portfolio evaluation, any evaluator can log in instantly with our pre-seeded Public Viewer persona. Notice the truthful badging across the header: SentinelOps never pretends synthetic demo data is live production traffic. 
  > 
  > Let's look at `INC-0001`. This scenario simulates a classic real-world disaster: a newly deployed release of our checkout service introduces an unclosed database transaction leak, causing database connection exhaustion."

---

### Scene 4: Deep Telemetry Correlation & Investigation (05:00 – 07:30)

- **Visual:** Incident detail view `/incidents/INC-0001`. Show correlated metrics, log streams, and the AI investigation summary.
- **Action:**
  1. Hover over the metric chart showing the sudden 5xx error rate spike from 0.02% to 14.8%.
  2. Scroll to the log stream: point out that database connection strings, JWT tokens, and user credentials have been automatically redacted by our backend redactor service (`[REDACTED_CREDENTIAL]`).
  3. Open the **Investigation** tab: show the LangGraph output displaying structured hypotheses with confidence scores:
     - *Hypothesis 1 (94% confidence):* Unclosed PostgreSQL transaction in `checkout-service` DB client pool.
     - *Hypothesis 2 (6% confidence):* Network partition between application container and database pooler.
- **Narrator (Shylesh Kumar):**
  > "Notice how SentinelOps triages this incident. First, the metrics timeline correlates the error spike directly with the GitHub deployment webhook timestamp. 
  > 
  > Second, all incoming logs pass through our Sensitive Data Redactor before storage, guaranteeing zero credential leaks. 
  > 
  > Third, our LangGraph investigation engine generates grounded, evidence-backed hypotheses. Unlike open-ended chatbots, it cannot execute arbitrary PromQL or LogQL; it queries strictly bounded, allowlisted tools."

---

### Scene 5: Immutable Exact-SHA Code Inspection (07:30 – 09:30)

- **Visual:** Click on the code location citation in Hypothesis 1. The inline Code Inspector modal opens.
- **Action:**
  1. Inspect the code snippet: shows `checkout-service/src/db.ts:42` with 20 lines of bounded context.
  2. Point out the exact immutable 40-character Git commit SHA displayed in the header.
  3. Show the missing `client.release()` call inside the database error handler.
- **Narrator (Shylesh Kumar):**
  > "Here is our exact-SHA GitHub Source Adapter in action. The investigation report does not guess where the code lives; it extracts a bounded window of code at the exact immutable commit SHA that triggered the deployment. 
  > 
  > This eliminates hallucinated line numbers and defends against path traversal. Evaluators can immediately inspect line 42 and confirm: `dbClient.acquire()` has no corresponding `release()` in the exception handler."

---

### Scene 6: Remediation Safety Boundary & Public Viewer Gate (09:30 – 11:30)

- **Visual:** Navigate to the **Remediation** tab. Display Proposal `REM-0001`: Rollback checkout service deployment from `v2.4.1` to `v2.4.0`.
- **Action:**
  1. Highlight the safety banner: `REMEDIATION_EXECUTION_MODE = simulate`.
  2. As the Public Viewer, click the primary action button **Execute Remediation**.
  3. The `ActionGateButton` halts the mutation and displays a toast notification:
     `[ACTION BLOCKED: Viewer role is restricted to read-only simulation. Responder or Admin credentials required.]`
  4. Switch preview mode to **Simulated Dry Run**: show the projected recovery trajectory (5xx error rate dropping back to 0.01% within 90 seconds).
- **Narrator (Shylesh Kumar):**
  > "Now we arrive at the core safety philosophy of SentinelOps. Under no circumstances do we allow automated AI agents to execute destructive commands against live production infrastructure. 
  > 
  > Furthermore, our Public Viewer security boundary prevents external demo users from triggering unauthorized mutations. When we attempt to execute the rollback as a Viewer, our server-side RBAC guard rejects the request with HTTP 403, and the UI provides immediate, transparent guidance. 
  > 
  > However, we can inspect the simulated dry run, which validates pre-conditions, verifies target rollback revisions, and projects recovery metrics."

---

### Scene 7: Post-Mortem Report Generation & Export (11:30 – 13:00)

- **Visual:** Navigate to `/reports`. Click **Generate Post-Mortem Report**.
- **Action:**
  1. View the newly assembled incident report: Executive Summary, Timeline Sequence, Correlated Evidence Items, Root Cause Analysis, and Actionable Action Items.
  2. Click **Export as Markdown**. Open the downloaded `.md` file to verify formatting.
  3. Click **Export as JSON** for programmatic SIEM integration.
- **Narrator (Shylesh Kumar):**
  > "With the incident mitigated, SentinelOps compiles an authoritative post-mortem report. The report synthesizes the entire timeline: detection timestamp, telemetry spikes, immutable code diffs, and remediation audit logs. 
  > 
  > Evaluators can export this report in standardized Markdown for engineering documentation or structured JSON for compliance audits."

---

### Scene 8: Engineering Rigor, Test Evidence & Retrospective (13:00 – 14:15)

- **Visual:** Slide displaying SentinelOps Engineering Metrics & Verification Ledger.
- **Summary Bullet Points on Screen:**
  - **Monorepo Test Suite:** 519 automated tests passing across 199 suites (0 failures).
  - **Authoritative Invariants:** PostgreSQL authoritative store, transactional durable queue with `SKIP LOCKED`, zero BullMQ, triple execution profiles (H / L / E).
  - **Zero Cost Ceiling:** 100% free-tier verified ($0 spending across Vercel, Render, Supabase, Upstash).
  - **Accessibility:** WCAG 2.1 AA certified high-contrast palette.
- **Narrator (Shylesh Kumar):**
  > "To conclude: SentinelOps proves that autonomous AI reliability engineering can be achieved with surgical restraint, verifiable contracts, and zero operational expenditure. 
  > 
  > Our repository is covered by 519 automated tests across 199 suites, spanning unit, integration, RLS security, and accessibility audits. 
  > 
  > Thank you for exploring SentinelOps. Full source code, architecture specifications, and reproduction runbooks are available in our GitHub repository."

---

## 3. Pre-Recording Technical Checklist

- [ ] Clear browser cache, cookies, and local storage (`sentinelops_*` keys).
- [ ] Confirm Render backend is warm by running `curl https://sentinelops-api-ug89.onrender.com/health/liveness`.
- [ ] Confirm Vercel frontend loads cleanly with no console warnings.
- [ ] Set display resolution to exactly 1920x1080 at 100% scaling.
- [ ] Disable desktop notifications and system audio chimes.
- [ ] Test microphone input levels (peak at -6 dB, normalize to -14 LUFS).

