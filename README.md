# SentinelOps — Repository-Aware Incident Operations Platform

[![Node.js](https://img.shields.io/badge/node-v24%20LTS-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Security Policy](https://img.shields.io/badge/Security-Strict%20Zero--Secrets-red)](./SECURITY.md)

SentinelOps is a repository-aware incident operations and root-cause analysis platform. Rather than requiring operators to manually paste raw logs or codebases into a chat window, SentinelOps connects an authorized GitHub repository (at an immutable commit SHA), deployment/CI events, OpenTelemetry application telemetry, service dependencies, and runbooks to perform bounded, evidence-grounded investigations with simulated-only remediation.

---

## 1. Collaborative Engineering Team Model

SentinelOps is developed by a two-member software engineering team in accordance with the v5.0 Team Execution Contract:

- **Team Member 1 (TM1) — Sai Krishnaa (Backend & Platform Lead):**  
  Owns the NestJS API, PostgreSQL schema, row-level security (RLS), transactional durable jobs (`background_jobs` with `SKIP LOCKED`), Redis caching/rate limiting, OpenTelemetry ingestion, GitHub App webhook validation, LangGraph investigation engine, and cloud deployment governance.
- **Team Member 2 (TM2) — Shylesh Kumar (Frontend & Product Lead):**  
  Owns the Next.js web application, UI/UX design system, component hierarchy, accessibility compliance (WCAG AA), interactive demo scenarios, Playwright end-to-end testing, and public portfolio presentation.

---

## 2. Three Execution Profiles (H / L / E)

SentinelOps is architected around three locked execution profiles:

| Profile | Target Environment | Characteristics |
|---|---|---|
| **Profile H** | **Hosted Public Portfolio**<br>*(Vercel + Render + Supabase + Upstash)* | Zero-cost hosting tier ($0/mo). Worker process disabled (`WORKER_ENABLED=false`). Public visitors are restricted to read-only Viewer access and pre-seeded synthetic scenarios. `REMEDIATION_EXECUTION_MODE=simulate`. |
| **Profile L** | **Complete Local Product**<br>*(Docker Compose on Developer Machine)* | Full NestJS API + separate PostgreSQL durable worker process, local Postgres, local Redis, OTel Collector, Loki, Prometheus, Tempo, Grafana, and synthetic target microservices. Full crash recovery and live telemetry correlation. |
| **Profile E** | **Optional Time-Boxed EC2 Proof**<br>*(Owner-Provisioned AWS Instance)* | Same Docker Compose stack running on an EC2 instance within introductory credits for live demonstration and recording, followed by immediate teardown. |

---

## 3. Technology Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, Radix UI.
- **Backend:** NestJS, TypeScript, Zod schema validation.
- **Database & Queue:** PostgreSQL (Supabase / local container) with transactional durable background queue (`FOR UPDATE SKIP LOCKED`).
- **Cache & Rate Limiting:** Redis (Upstash REST API in Profile H; local Redis container in Profile L).
- **AI Investigation:** LangGraph.js bounded investigation workflow with deterministic fallback logic.
- **Telemetry & Observability:** OpenTelemetry (OTLP), Loki, Prometheus, Grafana (Profile L/E).
- **Toolchain & CI:** Node.js 24 LTS, pnpm, Docker Desktop, GitHub Actions.

---

## 4. Repository Governance & Branching Model

SentinelOps follows a strict trunk-based feature workflow:

```
main (protected primary branch)
  │
  ├── feature/<workstream-name>/tm1  (TM1 implementation branch)
  └── feature/<workstream-name>/tm2  (TM2 implementation branch)
```

- **Branch Naming Standard:** `feature/<workstream-name>/tm1` and `feature/<workstream-name>/tm2`.
- **Commit Format:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- **Code Review:** Reciprocal peer review is mandatory before merging into `main`. Self-approvals are prohibited.
- **Merge Strategy:** Squash and merge into `main`.

---

## 5. Security & Zero-Secrets Policy

- **Zero Secrets in Repository:** Real credentials, `.env` files, API keys, and private certificates are strictly excluded via [`.gitignore`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/.gitignore).
- **Configuration Template:** Use [`.env.example`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/.env.example) to configure local environment variables.
- **Vulnerability Disclosure:** See [`SECURITY.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/SECURITY.md) for vulnerability reporting and emergency secret revocation procedures.

---

## 6. Private Canonical Reference Documents

The five canonical specification and prompt documents (`docs/spec/sentinelops-project-details.md`, `docs/research/SentinelOps-Cloud-Free-Tier-and-Proof-Report.md`, and prompt packs in `docs/prompts/`) are private development materials. They are excluded from Git commits via `.gitignore` to protect internal operational details while remaining accessible locally on disk for AI coding assistants. Authorized team members can access these reference files securely outside Git via the team password vault.

---

## 7. Current Project Status

Current phase: **Phase 00: Pre-work, Repository Setup & Governance (IN PROGRESS)**.  
See [`STATUS.md`](file:///c:/Users/saikr/OneDrive/Desktop/sentinelops/STATUS.md) for phase tracking, decisions, and acceptance status.

