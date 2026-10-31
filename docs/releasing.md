# SentinelOps Release Engineering & Versioning Guide

> **Author:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §19, §18.2, Appendix H, Appendix Q.1  
> **Status:** Authoritative  

---

## 1. Release Philosophy & Cadence

SentinelOps adheres to strict, automated release engineering principles to guarantee high reliability, zero secret leakage, and reproducible artifact provenance.

1. **Semantic Versioning (SemVer 2.0.0):**
   * Releases follow `vMAJOR.MINOR.PATCH` format:
     * `MAJOR`: Incompatible API breaking changes or architectural migration shifts.
     * `MINOR`: Backward-compatible new reliability features, domain capabilities, or UI views.
     * `PATCH`: Backward-compatible bug fixes, security hardening, or documentation corrections.
2. **Conventional Commits Standard:**
   * All pull requests and squash-merge commits must conform to the Conventional Commits specification:
     * `feat(...)`: Adds user-facing features or new API endpoints.
     * `fix(...)`: Fixes bugs, regression issues, or unintended behaviors.
     * `ci(...)`: GitHub Actions workflow, runner, or release pipeline modifications.
     * `docs(...)`: Architectural documentation, runbooks, or API specifications.
     * `chore(...)`: Dependency updates, toolchain pinning, or repository maintenance.

---

## 2. Release Tagging & Promotion Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Human as Human Operator
    participant Git as Git Repository
    participant GH as GitHub Actions (release.yml)
    participant Releases as GitHub Releases / SBOM

    Human->>Git: git checkout main && git pull --ff-only
    Human->>Git: git tag -a v1.0.0 -m "Release v1.0.0"
    Human->>Git: git push origin v1.0.0
    Git->>GH: Webhook trigger (tags: v*)
    GH->>GH: Setup Node 24 & pnpm install --frozen-lockfile
    GH->>GH: Run monorepo build (pnpm build)
    GH->>GH: Generate SPDX 2.3 SBOM
    GH->>Releases: Create GitHub Release with auto-generated notes & SBOM artifact
```

### Step-by-Step Operator Instructions
To promote an approved release:

1. **Ensure Local Clean State:**
   ```powershell
   git switch main
   git pull --ff-only origin main
   git status
   ```
2. **Create Signed or Annotated Release Tag:**
   ```powershell
   git tag -a v1.0.0 -m "Release v1.0.0: SentinelOps Core Autonomous Reliability Platform"
   ```
3. **Push Tag to Remote GitHub:**
   ```powershell
   git push origin v1.0.0
   ```
4. **Automated Verification:**
   * GitHub Actions runs `.github/workflows/release.yml`.
   * It builds all workspaces (`apps/web`, `services/api`, `services/worker`).
   * It generates a compliant Software Bill of Materials (SPDX 2.3).
   * It publishes the GitHub Release with automated changelog notes and the attached `.spdx.json` artifact.

---

## 3. Emergency Release Rollback Runbook

If a critical defect or degradation is detected post-release, follow this three-step rollback protocol:

### Stage 1: Frontend & Backend Instant Cloud Rollback
* **Vercel (Frontend Web Console):**
  * Open Vercel Project Dashboard $\to$ **Deployments**.
  * Locate the previous stable deployment hash $\to$ Click **Instant Rollback**.
  * Traffic shifts to the prior verified build in under 5 seconds.
* **Render (Backend API):**
  * Open Render Service Dashboard $\to$ **Events / Deploys**.
  * Select the prior green deploy revision $\to$ Click **Rollback to this deploy**.

### Stage 2: Git Tag & Commit Reversion
* On a clean local terminal:
  ```powershell
  git switch main
  git pull --ff-only origin main
  git revert <bad-commit-sha> -m 1
  git push origin main
  ```

### Stage 3: Database State Isolation & Recovery (If Schema Affected)
* If the bad release altered the database schema or corrupted state:
  1. Verify the incident using post-incident reports.
  2. Execute the disaster recovery drill procedure in `docs/backup-recovery.md`.
  3. Validate data integrity on a local disposable container before touching production databases.

---

## 4. Release Audit & Signoff Checklist

Before approving a production release tag:
- [ ] All 6 CI workflow jobs pass on `main`.
- [ ] Next.js production build compiles with exit code 0 and zero TypeScript errors.
- [ ] All 499 automated monorepo unit, integration, and E2E tests pass.
- [ ] Zero secrets verified across working tree (`node scripts/check-gitignore.mjs`).
- [ ] Public Viewer role mutation boundaries and simulate-only remediation invariant remain strictly intact.
