# Cloud Provider Eligibility, Free-Tier Limits & Cost Policy (2026 Audit)

> **Status:** Binding Policy  
> **Milestone:** Foundation (Repository Setup & Governance)  
> **Verification Date:** 2026-10-28  
> **Traceability:** Spec §4, §20, §24, Appendix O, Dated Research Report  

---

## 1. Zero-Cost ($0) Spending Ceiling Policy

1. **Strict $0 Baseline for Hosted Demonstration:**  
   The public portfolio deployment (Profile H) operates exclusively on zero-cost free plans:
   - **Vercel:** Hobby Plan ($0)
   - **Render:** Free Web Service ($0)
   - **Supabase:** Free Tier ($0)
   - **Upstash:** Free Redis Database ($0)
   - **GitHub:** Free Public/Private Actions allocation ($0)
2. **Explicit Prohibition on Automatic Upgrades:**  
   No paid plan, credit card spend, or billable tier upgrade may be initiated autonomously.
3. **Owner-Only Provisioning Gate:**  
   All cloud account creations, IAM role configurations, billing dashboard verifications, and resource provisioning are performed exclusively by the human project owner.

---

## 2. 2026 Provider Eligibility Ledger & Official Verification

Every provider below was independently verified against current official documentation on **2026-10-28**:

| Provider & Role | Verification Status & Official Source | Verified Plan Baseline & Quotas | Technical Constraints & Billing Risks | Architectural Mitigation |
|---|---|---|---|---|
| **Vercel**<br>*(Frontend Next.js)* | **VERIFIED (Official Docs)**<br>[vercel.com/docs/plans/hobby](https://vercel.com/docs/plans/hobby) | **Hobby Tier ($0)**<br>• 1,000,000 function invocations/mo<br>• 4 active CPU-hours/mo<br>• 360 GB-hours provisioned memory/mo<br>• 100 deployments/day<br>• 300s max function duration | **Strictly non-commercial personal use.** Exceeding limits halts deployments or causes cooldowns until monthly reset. | Next.js handles presentation only. Long-running tasks execute in backend or pre-computed fixtures. |
| **Render**<br>*(Backend NestJS API)* | **VERIFIED (Official Docs)**<br>[render.com/docs/free](https://render.com/docs/free) | **Free Web Service ($0)**<br>• 750 free instance-hours/mo (shared across workspace)<br>• 0.1 CPU, 512 MB RAM<br>• Ephemeral filesystem | **15-minute inactivity spin-down** causing ~60s cold start on next HTTP request. **Background worker services NOT available on free tier.** Free Postgres expires after 30 days. | **Profile H Design:** Set `WORKER_ENABLED=false` and `DEMO_EXECUTION_PROFILE=hosted_fixture`. UI handles cold starts with loading indicator. Supabase is used for database. |
| **Supabase**<br>*(PostgreSQL & Auth)* | **VERIFIED (Official Docs)**<br>[supabase.com/pricing](https://supabase.com/pricing) | **Free Plan ($0)**<br>• 500 MB database storage<br>• 50,000 MAU<br>• 1 GB storage<br>• 5 GB egress bandwidth<br>• Up to 2 active projects | **Project automatically pauses after 7 days of inactivity.** Free plans do not include automated daily downloadable backups. | Run manual schema/data backups via `supabase db dump`. Free restoration window (1 year) via dashboard. Telemetry kept out of Postgres. |
| **Upstash Redis**<br>*(Rate limits & cache)* | **VERIFIED (Official Docs)**<br>[upstash.com/pricing/redis](https://upstash.com/pricing/redis) | **Free Tier ($0)**<br>• 500,000 commands/mo<br>• 250 MB data storage<br>• 10 GB monthly bandwidth<br>• 1 free database (no credit card needed) | 500k commands is a global request ceiling, not 500k incidents. High-frequency polling rapidly exhausts allowance. | **Nonauthoritative cache only:** PostgreSQL remains single source of truth. No BullMQ on Redis. Client-side debouncing and caching. |
| **GitHub Actions**<br>*(CI/CD Pipeline)* | **VERIFIED (Official Docs)**<br>[docs.github.com/billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions) | **Free Plan ($0)**<br>• Unlimited minutes for public repositories<br>• 2,000 minutes/mo for private personal accounts | Standard Linux runners consume minutes at 1:1 ratio. Windows consumes 2x; macOS consumes 10x. Exceeding allowance blocks workflow runs unless paid overage is enabled. | Keep CI workflows lean and fast. Run full end-to-end integration tests conditionally on PRs to `main`. Use Linux runners exclusively. |
| **AWS (Optional EC2)**<br>*(Profile E)* | **VERIFIED (Official Docs)**<br>[aws.amazon.com/free](https://aws.amazon.com/free/) | **Introductory Credits / Time-Boxed**<br>• $100 signup credit + up to $100 explore credits ($200 total)<br>• Free Account Plan lasts up to 6 months or until credits used | Public IPv4 addresses, EBS volume storage, and data egress incur real charges even when instances are stopped. | Profile E is **optional**. Strictly time-boxed. Owner sets spending budgets with alerts at 50%, 80%, and 100%. Teardown immediately after proof capture. |
| **Custom Paid Add-ons** | **NOT VERIFIED / NOT PERMITTED** | N/A | Any unlisted paid services, paid domain names, or external paid LLM plans. | Strictly prohibited by zero-spend policy. |

---

## 3. Profile-Specific Execution Contract

SentinelOps implements three explicit execution profiles to align with cloud constraints:

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Profile H: Hosted Public Portfolio (Vercel + Render + Supabase + Upstash) │
│ - WORKER_ENABLED=false (No background worker running on Render Free)      │
│ - DEMO_EXECUTION_PROFILE=hosted_fixture                                    │
│ - Public Viewer has read-only synthetic demo access                       │
│ - REMEDIATION_EXECUTION_MODE=simulate                                     │
└───────────────────────────────────────────────────────────────────────────┘
                                     │
┌───────────────────────────────────────────────────────────────────────────┐
│ Profile L: Complete Local Product (Docker Compose on Developer Machine)   │
│ - Full NestJS API + Separate PostgreSQL durable queue worker process      │
│ - Local Postgres (FOR UPDATE SKIP LOCKED queue), Local Redis, OTel stack  │
│ - Live synthetic telemetry generation and crash-recovery verification     │
└───────────────────────────────────────────────────────────────────────────┘
                                     │
┌───────────────────────────────────────────────────────────────────────────┐
│ Profile E: Optional Time-Boxed EC2 Demonstration Stack                    │
│ - Same Compose stack on owner-provisioned AWS instance                     │
│ - Requires owner pre-approval and immediate teardown after proof capture  │
└───────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Quota Exhaustion & Degradation Response Runbook

1. **Render Cold Start / Spin-Down:**  
   Frontend must display a polite, informative *"Backend waking up from free-tier sleep (~45s)..."* banner with a retry backoff.
2. **Upstash Redis Exhaustion:**  
   If Upstash Redis quota reaches 100%, the API must degrade gracefully: bypass Redis caching, log a warning, and fall back to direct PostgreSQL reads without dropping user requests.
3. **Supabase Inactivity Pause:**  
   If Supabase enters paused state, the human owner restores the project via the Supabase dashboard within the 1-year window.
4. **Third-Party AI Service Exhaustion:**  
   If OpenRouter or Groq tokens expire, the API immediately falls back to deterministic rule-based investigation without returning 500 errors.
