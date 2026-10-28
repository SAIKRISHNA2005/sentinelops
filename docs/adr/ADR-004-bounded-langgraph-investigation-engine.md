# ADR-004: Bounded LangGraph AI Investigation Engine & Deterministic Fallback

> **Status:** Accepted  
> **Milestone:** Architecture & Service Boundaries  
> **Decider:** Sai Krishnaa (Backend & Platform Lead)  
> **Consulted:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §4.2, §11, §24.2, §25.3  
> **Date:** 2026-10-28  

---

## Context & Problem Statement

Automated incident triage systems often employ generative AI to analyze error logs and telemetry. However, unconstrained LLM usage introduces severe risks:
1. **Hallucination & Fabricated Evidence:** Models invent non-existent file paths, phantom database errors, or hallucinated commit SHAs.
2. **Security Vulnerabilities:** Prompt-to-SQL or prompt-to-shell execution creates catastrophic injection and data destruction vectors.
3. **Provider Outages & Timeouts:** Third-party LLM APIs (Gemini, Groq, OpenAI) suffer rate limits, quota exhaustion, and latency spikes that would stall active incident response.

We must decide: How to structure the AI investigation engine to guarantee safety, evidence groundedness, and continuous availability during provider outages.

---

## Decision Drivers

1. **Zero Unbounded Execution:** Strictly ban prompt-to-SQL and prompt-to-shell execution.
2. **Evidence-Grounded Citations:** Every hypothesis must cite stored, immutable evidence IDs (`EV-xxx` / UUIDs).
3. **Deterministic Fallback:** An LLM provider timeout (>15s) or HTTP 429/500 must not crash the investigation or leave the incident in limbo.
4. **Honest Inconclusive State:** If gathered evidence is insufficient, the engine must return an explicit `inconclusive` status rather than inventing a plausible but fake root cause.

---

## Considered Options

- **Option A:** Monolithic Single-Prompt Analysis with Direct Database Access.
- **Option B:** Bounded LangGraph State Graph with Parameterized Tool Execution and Deterministic Fallback Engine.
- **Option C:** Pure Rule-Based Engine without AI.

---

## Decision Outcome

**Chosen Option: Option B — Bounded LangGraph State Graph with Parameterized Tools & Deterministic Fallback.**

### Architectural Guardrails:
1. **LangGraph Pipeline Nodes:**
   - `IngestIncidentContext`: Retrieves incident metadata and bounded telemetry window (T-15m to T+5m).
   - `ExtractEvidenceSignals`: Runs bounded regex patterns over stored logs and Prometheus latency percentiles.
   - `CorrelateDeploymentMarkers`: Matches stack-trace frames against exact GitHub deployment commit SHAs.
   - `EvaluateHypotheses`: Invokes LLM with strict JSON schema enforcing confidence scores and evidence ID references.
   - `SynthesizeTriageReport`: Produces structured markdown post-mortem summary.

2. **Security Boundaries:**
   - **No Shell / No SQL:** The AI agent possesses zero database query tools and zero shell execution tools. It consumes only pre-extracted, sanitized JSON evidence payloads.
   - **Telemetry Redaction:** PII, authorization tokens, and credentials are scrubbed before payloads are passed to LLM providers.

3. **Deterministic Fallback Engine (`DeterministicRulesEngine`):**
   - Configured fallback order: Primary LLM (Gemini 2.5 Flash) → Secondary LLM (Groq Llama 3.3 70B) → `DeterministicRulesEngine`.
   - If both LLMs fail or exceed 15s, hardcoded deterministic heuristics (e.g. matching `FATAL: remaining connection slots` to `Postgres Pool Saturation`) execute locally, returning valid hypotheses without external network dependencies.

4. **Inconclusive Handling:**
   - When evidence confidence is below threshold (<50%) or telemetry is missing, the engine emits `status: 'inconclusive'`, citing recommended diagnostic commands rather than asserting an unproven root cause.

---

## Pros & Cons

### Pros
- Eliminates AI hallucination of root causes by requiring stored evidence citations.
- 100% resilient to third-party API outages via deterministic fallback.
- Completely immune to prompt-injection-to-SQL or shell attacks.

### Cons
- LangGraph node transitions require structured state passing and TypeScript schema validation at each step.

