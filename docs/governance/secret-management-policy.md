# Secret Management, Key Inventory & Leak Incident Response Policy

> **Status:** Binding Policy  
> **Milestone:** Foundation (Repository Setup & Governance)  
> **Last Verified:** 2026-10-28  
> **Traceability:** Spec §15, §24.15, §24.16  

---

## 1. Zero-Secrets Policy

1. **Absolute Ban on Committed Secrets:**  
   No API keys, access tokens, database passwords, private certificates, or production connection strings may be committed to Git under any circumstances.
2. **Password Manager Vault:**  
   All developers must maintain a dedicated password manager vault (e.g., 1Password, Bitwarden, KeePass) named `SentinelOps-Vault`.
3. **Environment Separation:**  
   Distinct credentials must exist for Profile L (local compose dummy defaults) and Profile H (hosted cloud production). Local defaults must never be reused in hosted cloud environments.
4. **Client-Side Exclusion:**  
   Client-side Next.js code must never receive server secrets. Only variables prefixed with `NEXT_PUBLIC_` that represent public, non-sensitive URLs are permissible.

---

## 2. Key Inventory Specification (Spec §24.15)

Every secret required by the system is tracked in the secure vault with the following metadata schema:

| Secret Identifier | Purpose & Service | Rotation Cadence | Least-Privilege Scope | Emergency Revocation URL |
|---|---|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Backend DB migrations & RLS bypass (API only) | 90 days | Full Postgres DB read/write | [supabase.com/dashboard/project/_/settings/api](https://supabase.com/dashboard/project/_/settings/api) |
| `SUPABASE_ANON_KEY` | Public client auth sessions | 90 days | Public RLS-restricted access only | [supabase.com/dashboard/project/_/settings/api](https://supabase.com/dashboard/project/_/settings/api) |
| `UPSTASH_REDIS_REST_TOKEN` | Rate limiting & cache writes | 90 days | REST read/write on single database | [console.upstash.com/redis](https://console.upstash.com/redis) |
| `GITHUB_APP_PRIVATE_KEY` | Webhook verification & exact commit fetches | 180 days | Read-only repository contents on org repos | [github.com/settings/apps](https://github.com/settings/apps) |
| `GITHUB_APP_WEBHOOK_SECRET` | HMAC SHA-256 webhook payload signing | 180 days | Webhook delivery validation | [github.com/settings/apps](https://github.com/settings/apps) |
| `GROQ_API_KEY` | LLM investigation engine (fallback) | 90 days | Inference call quota limits | [console.groq.com/keys](https://console.groq.com/keys) |
| `GEMINI_API_KEY` | Primary LLM investigation engine | 90 days | Generative AI API quota limits | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |

---

## 3. Emergency Secret Leak Response Runbook (Spec §24.16)

If a secret is ever detected in Git history, pull requests, issue logs, or public bundles:

1. **Immediate Revocation (T0 to T+15m):**  
   Access the emergency revocation URL from the Key Inventory table above and revoke the compromised token immediately. Do not attempt to rewrite Git history first.
2. **Re-issuance & Vault Update (T+15m to T+30m):**  
   Generate a new token with least-privilege scopes and record it in `SentinelOps-Vault`.
3. **Environment Deployment (T+30m to T+45m):**  
   Update the secret in Vercel / Render dashboard environment settings and trigger an immediate zero-downtime redeployment.
4. **Git Scrubbing (T+45m to T+60m):**  
   If unpushed, discard or amend the local commit. If pushed, use `git filter-repo` or BFG Repo-Cleaner to sanitize git history, force-push to `main` with collaborator coordination, and notify all teammates to re-clone or rebase.
5. **Post-Incident Review:**  
   Document the leak vector, update `.gitignore`, and add negative automated scan patterns in `tests/governance-verification.test.mjs`.
