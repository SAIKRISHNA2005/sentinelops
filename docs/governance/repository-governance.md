# Repository Governance & Git Hygiene Policy

> **Status:** Binding Policy  
> **Milestone:** Foundation (Repository Setup & Governance)  
> **Last Verified:** 2026-10-28  
> **Traceability:** Spec §17, §19, §24.2, Universal Phase-Wise Git Instructions  

---

## 1. Official Branching Strategy & Mandatory Teammate Segregation

SentinelOps follows a disciplined, trunk-based feature workflow with strict teammate ownership:

```
main (protected, always deployable)
  │
  ├── feature/<workstream-name>/sai      (Sai Krishnaa implementation branch)
  └── feature/<workstream-name>/shylesh  (Shylesh Kumar implementation branch)
```

### 1.1 Mandatory Branch Naming Standard
1. **Named Teammate Suffix Required:** All feature branches must use the named teammate suffix:
   - `feature/<workstream-name>/sai` for **Sai Krishnaa** (Backend & Platform Lead)
   - `feature/<workstream-name>/shylesh` for **Shylesh Kumar** (Frontend & Product Lead)
   *(Legacy shorthand `/tm1` and `/tm2` are deprecated in favor of explicit named suffixes).*
2. **One Workstream Branch per Teammate per Phase:** The branch represents the whole phase deliverable, not tiny fragmented subtasks.
3. **No Phase Numbers in Branch Names:** Use descriptive slugs (e.g., `feature/product-journey/shylesh`, `feature/repository-governance/sai`).
4. **No Direct Pushes to `main`:** All changes must land via reviewed, CI-green Pull Requests.
5. **Always Branch from Latest `main`:** Keep branches short-lived and rebase/merge cleanly from updated `main`.

### 1.2 Mandatory Non-Interference Rule (Strict Scope Boundary)
> [!CRITICAL]
> **Teammate 1 (Sai Krishnaa) shall NOT touch Teammate 2 (Shylesh Kumar)'s work, and Teammate 2 (Shylesh Kumar) shall NOT touch Teammate 1 (Sai Krishnaa)'s work.**
> 
> - **Backend / Platform Domain (Sai Krishnaa):** NestJS API (`services/api/`), Worker (`services/worker/`), PostgreSQL schema & migrations (`database/`), contracts (`packages/contracts/`), Dockerfiles, local compose, cloud deployment, and backend tests. Shylesh Kumar is strictly barred from modifying these files.
> - **Frontend / Product Domain (Shylesh Kumar):** Next.js web application (`apps/web/`), UI/UX design tokens, client components, user journeys, demo storyboards, accessibility tests, and frontend Playwright E2E suites. Sai Krishnaa must not modify these files.
> - **Shared Coordination Files (`docs/team/governance-and-contracts-handoff.md`, `STATUS.md`, `proof/manifest.json`):** Must be updated only in designated teammate sections, or reconciled by the designated integrator following reviewed pull requests. Unilateral or cross-boundary edits are strictly prohibited.

---

## 2. Commit Message Conventions (Conventional Commits)

Commit messages must follow the [Conventional Commits v1.0.0](https://www.conventionalcommits.org/) standard:

```
<type>(<scope>): <short imperative description>

[optional body describing why and what changed]

[optional footer, e.g., Refs: #12, Spec: §24.2]
```

### Allowed Types
- `feat`: A new user-facing or platform capability.
- `fix`: A bug fix or patch.
- `chore`: Repository configuration, toolchain updates, or hygiene tasks.
- `docs`: Documentation additions or revisions.
- `test`: Adding or updating test suites, fixtures, or verification scripts.
- `refactor`: Code restructuring without modifying observable behavior.
- `ci`: Changes to GitHub Actions workflows or build scripts.

---

## 3. Pull Request & Review Standards

Every Pull Request must satisfy the following standards:

1. **Descriptive Title:** Matching conventional commit syntax (e.g., `feat(product): establish user journey, storyboard, evidence and acceptance checklist`).
2. **Comprehensive Description:**
   - Summary of changes and changed components.
   - Verification command and genuine terminal outputs.
   - Security considerations and `.gitignore` impact.
   - Traceability back to canonical spec clauses.
3. **Genuine Peer Review (No Blind Prewritten "LGTM"s):**
   - The reviewing teammate must inspect the diff line-by-line, verify that test evidence is genuine, ensure no cross-scope code was modified, and confirm zero secrets.
   - Self-approvals and automated rubber-stamping are strictly prohibited.
4. **Merge Method:** **Squash and Merge** is required for clean, linear history on `main`.
5. **Human Execution:** All Git operations (`add`, `commit`, `push`, `switch`, `merge`) are strictly human-operated. AI assistants must provide copy-paste commands and never mutate Git state directly.

### 3.1 Post-Merge Branch Cleanup Procedure
When using **Squash and Merge**, GitHub compresses all commits from the feature branch into a single new commit on `main`. Because this new commit has a different SHA than local branch commits, standard `git branch -d <branch>` may output a warning:
```text
error: The branch '<branch>' is not fully merged.
```
**Safe Cleanup Workflow:**
1. Confirm the Pull Request is merged on GitHub.
2. Switch to `main` and pull the latest changes:
   ```powershell
   git switch main
   git pull origin main
   ```
3. Verify that the squash commit appears in the git log:
   ```powershell
   git log -1 --oneline
   ```
4. Once verified on `main`, safely force-delete the local feature branch:
   ```powershell
   git branch -D feature/<workstream-name>/<teammate>
   ```
5. Prune stale remote tracking references:
   ```powershell
   git remote prune origin
   ```

---

## 4. Phase Completion Gate Criteria

A phase or milestone is officially complete **only** when all of the following criteria are satisfied:
1. **Implementation Complete:** Both teammates have completed their assigned scope per the team matrix.
2. **Automated Verification:** All unit, integration, and contract tests execute cleanly with recorded output.
3. **Genuine Peer Review:** Each PR receives a genuine line-by-line review and approval from the peer collaborator.
4. **Merged to `main`:** Both PRs are squashed and merged into `main`.
5. **CI / Integration Verification:** All checks pass on the integrated `main` branch.
6. **Evidence Manifest Updated:** `proof/manifest.json` and `STATUS.md` record honest results without fabrication.
7. **Budget Safeguard:** $0 spend ceiling verified across all free-tier cloud accounts.

---

## 5. GitHub Repository Security Configuration

The repository owner must ensure the following settings are enabled on GitHub:

| Security Control | Required Configuration | Spec Reference |
|---|---|---|
| **Branch Protection (`main`)** | Require pull request before merging; require status checks to pass; block force pushes; restrict deletions. | Spec §24.2 (Step 6) |
| **Workflow Permissions** | Set to **Read repository contents** (least privilege); workflows request write permissions explicitly. | Spec §24.2 (Step 7) |
| **Secret Scanning** | Enable Secret Scanning & Push Protection to reject commits containing tokens. | Spec §24.2 (Step 8) |
| **Dependabot** | Enable Dependabot alerts and Dependabot security updates. | Spec §24.2 (Step 8) |
| **2FA Requirement** | Both collaborators must enforce two-factor authentication on their GitHub accounts. | Spec §24.2 (Step 1) |

---

## 6. Repository Hygiene & `.gitignore` Maintenance

- Every milestone introduces new tools or artifacts and must review `.gitignore` before the first commit.
- Never ignore committed essentials: `.env.example`, lockfiles (`pnpm-lock.yaml`), SQL migrations, seeds, fixtures, test configs, or documentation.
- Test ignore patterns using manual commands or Node.js verification scripts rather than pushing trial commits.
