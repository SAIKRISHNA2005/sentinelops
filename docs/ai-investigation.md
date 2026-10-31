# SentinelOps — AI Provider Layer, Agent Runtime & Bounded Investigator Architecture

> **Authoritative Specification Document**  
> **Topic:** Multi-Provider Router, Sensitive Redaction, Allowlisted Tool Registry, Agent Identity Model, Bounded LangGraph Workflow, and Evaluation Baseline  
> **Authors:** Sai Krishnaa (Backend & Platform Lead)  
> **Traceability:** Spec §6 Feature 6, §11, Appendix F.1, Appendix O.1–O.5, Appendix P.3  

---

## 1. Executive Summary & Design Principles

The SentinelOps AI Investigation Engine delivers automated, evidence-grounded incident analysis while enforcing strict engineering safety boundaries:
1. **"Never Trust LLM for Direct Actions":** The AI model never executes live shell commands, arbitrary SQL queries, or remote network calls. It operates within a strictly allowlisted tool registry.
2. **"Evidence Grounding Invariant":** Every hypothesis emitted by the model must cite verified evidence IDs (`EV-xxx`) from the pre-collected evidence package. Hallucinated citations are detected and stripped.
3. **"Deterministic Fallback Guarantee":** When AI providers are unconfigured, rate-limited, timed out, or offline, the platform automatically falls back to rule-based deterministic diagnostics, guaranteeing 100% demo availability.
4. **"Ranking Score, Not Probability":** Model confidence is represented as a relative ranking score (0.00 to 1.00) and confidence tier (`high`, `medium`, `low`), explicitly distinguishing subjective ranking from a calibrated statistical probability.

---

## 2. Multi-Provider Router & Error Taxonomy

The `LlmProviderRouter` abstracts third-party LLM providers (e.g. OpenRouter, Gemini, OpenAI) and local mocks behind a unified interface:

```mermaid
flowchart TD
    Req[Investigation Request] --> Redactor[Agent Redactor & Data Gate]
    Redactor --> Router[LLM Provider Router]
    Router --> CheckAvail{Primary Provider Available?}
    CheckAvail -->|Yes| OpenRouter[OpenRouter Adapter]
    CheckAvail -->|No / Cooldown| Mock[Mock Scripted Provider]
    OpenRouter -->|Success| Parser[Structured JSON Parser]
    OpenRouter -->|Auth Error 401| MarkMisconfigured[Mark Misconfigured & Cooldown]
    MarkMisconfigured --> Mock
    OpenRouter -->|RateLimit 429 / Timeout| Backoff[Exponential Backoff & Cooldown]
    Backoff --> Mock
    Mock --> Parser
    Parser --> CitationCheck{Validate Citations}
    CitationCheck -->|All Valid| EmitReport[Structured Report]
    CitationCheck -->|Hallucinations| StripHallucination[Strip Unsupported Citations]
    StripHallucination --> EmitReport
    Router -->|All AI Outage| Deterministic[Deterministic Rules Engine]
    Deterministic --> EmitReport
```

### Provider Error Taxonomy:
- **`AUTH` (HTTP 401/403):** Invalid API key or missing permissions. Marked as `misconfigured`. **Zero retries.** Immediately trips circuit breaker cooldown.
- **`RATE_LIMIT` (HTTP 429):** Provider quota or token exhaustion. Triggers exponential backoff with jitter up to `maxRetries = 2`, then shifts provider to cooldown.
- **`TIMEOUT` (HTTP 408 / Deadline Exceeded):** Provider call exceeds bounded deadline (15000ms). Triggers timeout exception and falls back.
- **`OUTAGE` (HTTP 500/502/503/504):** Upstream provider failure. Shifts provider to 30-second cooldown.
- **`INVALID_OUTPUT`:** Output fails JSON parse or schema invariants. Treated as non-retryable for the current prompt.

---

## 3. Redaction Pipeline & Prompt Injection Defense

Before any prompt is transmitted to an external LLM provider:
1. **Strict Gate:** If `LLM_EXTERNAL_DATA_ENABLED=false` (default for privacy and cost control), the router immediately directs execution to the local deterministic engine.
2. **Data Scrubbing:** Telemetry payloads pass through the `Redactor` engine, stripping JWT tokens, AWS access keys, GitHub tokens, database connection URIs, credit card numbers (Luhn algorithm), and personal email addresses.
3. **Untrusted Data Boundary:** All raw logs, deployment commit messages, and stack traces are wrapped in explicit boundary markers:
   ```xml
   <UNTRUSTED_SIGNAL source="logs" timestamp="2026-10-28T14:06:00.000Z">
   Connection timeout pool exhausted: max 20 connections in pool reached
   </UNTRUSTED_SIGNAL>
   ```
4. **Prompt Injection Neutralization:** Common adversarial overrides (e.g. `ignore previous instructions`, `system prompt:`) are sanitized into safe markers (`[INJECTION_NEUTRALIZED]`), preventing prompt-level subversion of tool boundaries.

---

## 4. Allowlisted Tool Registry & Security Boundaries

The `ToolRegistry` enforces an allowlist of 9 bounded investigation tools:

| Tool Name | Type | Description | Security Guardrails |
|---|---|---|---|
| `get_incident_context` | Read-only | Retrieves incident metadata and service topology | Bounded by incident UUID |
| `query_service_logs` | Read-only | Queries service logs with error signatures | Capped at 50 rows maximum; filtered |
| `get_service_metrics` | Read-only | Scrapes allowlisted PromQL metrics | Only `error_rate`, `latency_p95`, `request_rate` |
| `get_recent_deployments` | Read-only | Retrieves deployment markers and exact commit SHAs | Includes correlation disclaimer |
| `get_dependency_health` | Read-only | Scrapes upstream/downstream dependency SLOs | Restricted to registered dependencies |
| `search_runbooks` | Read-only | Searches standard operating procedures | Read-only title/slug matches |
| `find_similar_incidents` | Read-only | Searches historical incidents by error signature | Read-only catalog search |
| `create_hypothesis` | Analysis | Constructs a candidate root-cause hypothesis | Must reference valid evidence IDs |
| `propose_remediation` | Propose | Generates a simulated remediation proposal | **Live execution strictly blocked** |

### Mandatory Tool Invariants:
- **No Arbitrary SQL / PromQL / LogQL:** Prompts cannot supply raw SQL queries or PromQL expressions. All queries are parameterized by pre-compiled templates.
- **No Shell Execution:** Zero tools exist to run local shell or terminal commands.
- **Viewer Role Boundary:** Users with role `viewer` are strictly blocked from invoking mutating tools (`propose_remediation`, `create_hypothesis`).

---

## 5. Bounded GitHub Source Adapter

The GitHub source adapter (`BoundedGitHubSourceAdapter`) retrieves code snippets for stack trace frames:
- **Exact Commit SHA Check:** Validates 40-character hexadecimal SHA. Rejects branch names (`main`, `HEAD`) to ensure immutable revision lookup.
- **Path Traversal Protection:** Validates relative file paths; rejects `..`, leading slashes, drive letters, and URL schemes.
- **Bounded Line Window:** Extracts a window capped at **50 lines maximum** around the target line.
- **Typed Degraded State:** Returns `SourceUnavailable` with reason (`missing_mapping`, `mismatched_commit`, `missing_file`, `frame_out_of_bounds`) rather than inventing code.

---

## 6. Agent Identity & Capability Model (Appendix O.3)

SentinelOps models the autonomous investigator as an explicit, auditable agent identity:
- **Default Identity:** `sentinel-investigator` (`00000000-0000-4000-a000-000000000001`).
- **Capability Scopes:** Each tool call requires an active `agent_capability` entry with `max_calls` caps and expiration checks.
- **Revocability:** Revoking an agent identity immediately halts all in-progress tool steps.
- **Anti-Self-Approval Rule:** **AI agents cannot approve their own remediation proposals.** Approval requires explicit human authentication (`admin` or `responder`).

---

## 7. Bounded LangGraph Workflow Engine

The `InvestigationGraph` state machine executes a bounded cycle:

```
[Start] ──> [Ingest Evidence Context] ──> [Check Provider Gate]
                                                    │
                 ┌──────────────────────────────────┴───────────────────┐
                 ▼ (Available & Permitted)                              ▼ (Unavailable / Local)
       [Model Turn (OpenRouter)]                                [Deterministic Fallback]
                 │                                                      │
                 ▼                                                      ▼
     [Citation Grounding Validator]                           [Evaluate Canonical Diagnostics]
                 │                                                      │
                 ▼                                                      ▼
        [Tool Execution Loop]                                  [Synthesize Invariant Report]
   (Max 8 calls, Max 120s timeout)                                      │
                 │                                                      │
                 └───────────────────────┬──────────────────────────────┘
                                         ▼
                                   [Finish Report]
```

### Citation Grounding & Hallucination Defense:
- Every hypothesis returned by the LLM is inspected against `validEvidenceIds` (all IDs in the incident's immutable evidence package).
- Any hallucinated ID is recorded in `unsupportedEvidenceIds` and stripped from the hypothesis citations.
- If signals are missing or flat (e.g. Scenario 5), the engine returns `status: 'inconclusive'`, with next recommended telemetry checks.

