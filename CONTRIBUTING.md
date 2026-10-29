# Contributing to SentinelOps

> **Scope:** Repository collaboration, branching standards, and engineering hygiene  
> **Traceability:** Spec §4.3, §28, AGENTS.md §5  

---

## 1. Scope Non-Interference Contract

- **Sai Krishnaa (TM1):** Owns backend, NestJS API, PostgreSQL schema, RLS, durable worker, telemetry, and platform infrastructure.
- **Shylesh Kumar (TM2):** Owns Next.js frontend, design system, UI components, accessibility, client state, and synthetic demo microservices.
- **Rule:** Neither teammate modifies files owned by the other without explicit coordination in the phase handoff file.

## 2. Branching & Commit Conventions

- **Branch Naming Standard:** Always use `feature/<workstream-name>/sai` or `feature/<workstream-name>/shylesh`. Never include phase numbers in branch names.
- **Conventional Commits:** Use type prefixes (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`) followed by a clear description.
- **Universal Git Safety Rule:** AI coding agents must NEVER execute Git commands. All commits, branch operations, and pushes are performed exclusively by the human engineer in their local terminal.

## 3. Quality & Verification Gates

Before submitting a pull request:
1. Run `pnpm test` (or `powershell scripts/verify-phase.ps1`) to ensure all test suites pass.
2. Verify zero secrets are committed.
3. Ensure all tests and documentation reflect updated contracts.

