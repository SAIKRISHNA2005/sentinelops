# Repository Governance & Git Hygiene Policy

> **Status:** Binding Policy  
> **Owning Phase:** Phase 00 (Pre-work & Governance)  
> **Last Verified:** 2026-10-28  
> **Traceability:** Spec §17, §19, §24.2, Universal Phase-Wise Git Instructions  

---

## 1. Official Branching Strategy

SentinelOps follows a disciplined, trunk-based feature workflow:

```
main (protected, always deployable)
  │
  ├── feature/<workstream-name>/tm1  (TM1 implementation branch)
  └── feature/<workstream-name>/tm2  (TM2 implementation branch)
```

### Mandatory Rules
1. **One Workstream Branch per Teammate per Phase:** The branch represents the whole phase deliverable, not tiny fragmented subtasks.
2. **Naming Convention:** `feature/<workstream-name>/tm1` or `feature/<workstream-name>/tm2`.
3. **No Phase Numbers or Arbitrary IDs in Branch Names:** Use descriptive slugs (e.g., `feature/repository-governance/tm1`, `feature/incident-management/tm1`).
4. **No Direct Pushes to `main`:** All changes must land via reviewed, CI-green Pull Requests.
5. **Always Branch from Latest `main`:** Keep branches short-lived and rebase/merge cleanly from updated `main`.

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

### Examples
- `feat(api): add transactional incident creation with optimistic locking`
- `test(contracts): add validation suite for INC-0001 fixtures`
- `chore(repo): configure root gitignore and secret management policy`

---

## 3. Pull Request & Review Standards

Every Pull Request must include:
1. **Descriptive Title:** Matching conventional commit syntax (e.g., `feat(governance): establish repository hygiene, contracts and cloud policy`).
2. **Comprehensive Description:**
   - Phase ID and Teammate identity (TM1 or TM2).
   - Summary of changes and changed components.
   - Verification command and real terminal outputs.
   - Security considerations and `.gitignore` impact.
   - Traceability back to canonical spec clauses.
3. **Merge Method:** **Squash and Merge** is preferred for clean, linear history on `main`.
4. **Human Execution:** All Git operations (`add`, `commit`, `push`, `switch`, `merge`) are strictly human-operated. AI assistants must provide copy-paste commands and never mutate Git state directly.

---

## 4. GitHub Repository Security Configuration

The repository owner must ensure the following settings are enabled on GitHub:

| Security Control | Required Configuration | Spec Reference |
|---|---|---|
| **Branch Protection (`main`)** | Require pull request before merging; require status checks to pass; block force pushes; restrict deletions. | Spec §24.2 (Step 6) |
| **Workflow Permissions** | Set to **Read repository contents** (least privilege); workflows request write permissions explicitly. | Spec §24.2 (Step 7) |
| **Secret Scanning** | Enable Secret Scanning & Push Protection to reject commits containing tokens. | Spec §24.2 (Step 8) |
| **Dependabot** | Enable Dependabot alerts and Dependabot security updates. | Spec §24.2 (Step 8) |
| **2FA Requirement** | Both collaborators must enforce two-factor authentication on their GitHub accounts. | Spec §24.2 (Step 1) |

---

## 5. Repository Hygiene & `.gitignore` Maintenance

- Every phase introduces new tools or artifacts and must review `.gitignore` before the first commit.
- Never ignore committed essentials: `.env.example`, lockfiles (`pnpm-lock.yaml`), SQL migrations, seeds, fixtures, test configs, or documentation.
- Test ignore patterns using manual commands or Node.js verification scripts rather than pushing trial commits.

