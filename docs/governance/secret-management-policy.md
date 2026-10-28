# Secret Management, Key Inventory & Leak Incident Response Policy

> **Status:** Binding Policy  
> **Owning Phase:** Phase 00 (Pre-work & Governance)  
> **Last Verified:** 2026-10-28  
> **Traceability:** Spec §15, §24.15, §24.16  

---

## 1. Zero-Secrets Policy

1. **Absolute Ban on Committed Secrets:**  
   No API keys, access tokens, database passwords, private certificates, or production connection strings may be committed to Git under any circumstances.
2. **Password Manager Vault:**  
   All developers must maintain a dedicated password manager vault (e.g., 1Password, Bitwarden, KeePass) named `SentinelOps-Vault`.
3. **Environment Segregation:**  
   - Local development uses `.env` (strictly ignored by Git).
   - Hosted environments (Vercel, Render) receive configuration solely via provider dashboard environment settings.
   - Example templates (`.env.example`) must contain non-working placeholder values only.

---

## 2. Key Inventory & Credential Lifecycle (Spec §24.15)

All project credentials must be tracked in the owner's password manager using the following ledger format:

| Credential Name | Generation Source | Runtime Component | Exposure Tier | Rotation Procedure |
|---|---|---|---|---|
| **Supabase DB Password** | Supabase Dashboard | Backend (`DATABASE_URL`) | Server-Side Only | Reset in Supabase Dashboard → Database Settings → Connection String |
| **Supabase Publishable Key** | Supabase Dashboard | Frontend & Backend API | Browser Safe (`sb_publishable_...`) | Roll in Supabase API Keys tab |
| **Supabase Secret Key** | Supabase Dashboard | Backend API Only | **Strictly Server-Side** (`sb_secret_...`) | Roll in Supabase; redeploy backend |
| **OpenRouter / Groq API Key** | Provider Consoles | Backend API (`api`) | **Strictly Server-Side** | Revoke in provider dashboard; generate new key |
| **Ingestion API Token** | `openssl rand -hex 32` | API + Demo Services | Server-Side Only | Generate new token; update backend and services |
| **Webhook Signing Secret** | `openssl rand -hex 32` | API + GitHub App | Server-Side Only | Generate new secret; update GitHub App and Render |
| **Upstash REST Token** | Upstash Console | Backend API | Server-Side Only | Reset token in Upstash Redis database console |
| **EC2 SSH Key (`.pem`)** | AWS EC2 Console | Owner Workstation Only | Local Host Only | Delete key pair in AWS; launch new key |

---

## 3. Emergency Credential Leak Runbook (Spec §24.16)

If a secret or credential is inadvertently exposed in Git history, chat logs, or public repositories, follow this four-step incident response procedure immediately:

### Step 1: Revoke and Rotate at Provider Immediately
- Do **not** wait to rewrite Git history.
- Log in to the issuing provider (Supabase, Upstash, OpenRouter, GitHub, AWS).
- Revoke the compromised credential immediately to terminate any unauthorized active sessions.
- Generate a new replacement credential and store it in the password manager.

### Step 2: Update Environments & Redeploy
- Update local `.env` files.
- Update hosted environment variables in Render and Vercel.
- Trigger backend redeployment to pick up the rotated credentials.

### Step 3: Remove from Git & Assume Compromise
- Run `git rm --cached <leaked-file>` if tracked in the current index.
- If committed in prior commits: assume the secret was compromised at the exact instant of the push.
- Note: Rewriting Git history (`git filter-repo` or BFG) cleans local repository archives but does **not** un-compromise an already exposed secret.

### Step 4: Audit Access Logs for Abuse
- Check provider usage charts (Supabase Auth logs, Upstash command spikes, OpenRouter token billing, AWS CloudTrail).
- Document the incident, affected keys, and rotation confirmation in the project security log.

