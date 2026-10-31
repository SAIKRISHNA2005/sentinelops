# SentinelOps — AI Investigation Evaluation Baseline & Benchmark Results

> **Authoritative Evaluation Document**  
> **Traceability:** Spec §11.8, Appendix P.3  
> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Date:** 2026-10-31  
> **Environment:** Node.js v24.11.0 LTS / Windows Test Harness  

---

## 1. Evaluation Methodology & Metric Definitions

The evaluation harness (`EvaluationHarness` in `@sentinelops/agent-runtime`) benchmarks the investigation engine across the 5 canonical incident scenarios. Every run executes without mocking external success assumptions; metrics are calculated from real runtime results.

### Metric Definitions (Spec §11.8):
1. **Grounding Rate:** The ratio of valid, verified evidence citations to total citations in emitted hypotheses:
   $$\text{Grounding Rate} = \frac{\text{Valid Citations}}{\text{Total Citations}}$$
2. **Top-1 Accuracy:** The percentage of evaluated scenarios where the primary hypothesis correctly identifies the true root cause.
3. **Top-3 Accuracy:** The percentage of evaluated scenarios where the true root cause appears within the top 3 ranked hypotheses.
4. **Unsupported Claim Rate:** The proportion of emitted claims citing hallucinated or non-existent evidence IDs:
   $$\text{Unsupported Claim Rate} = \frac{\text{Hallucinated Citations}}{\text{Total Citations}}$$
5. **Inconclusive Correctness:** The ability of the engine to emit an explicit `inconclusive` status when evidence signals are insufficient or missing (preventing false-positive hallucinations).
6. **Average Latency:** Wall-clock duration of graph execution per incident investigation.

---

## 2. Canonical Scenario Evaluation Ledger

| Case ID | Scenario Name | Primary Signal | Expected Outcome | Measured Status | Top-1 Matched | Grounding Rate |
|---|---|---|---|---|---|---|
| **`eval-case-001`** | Scenario 1: Error Spike After Deployment | Deployment rev `5a3b1c8f` + pool timeouts | Bad deployment rollback | `complete` | YES (100%) | 1.0 (100%) |
| **`eval-case-002`** | Scenario 2: Downstream Dependency Failure | Inventory P95 latency >1400ms + 504 logs | Dependency saturation | `complete` | YES (100%) | 1.0 (100%) |
| **`eval-case-003`** | Scenario 3: Database Pool Exhaustion | `FATAL: remaining connection slots` | Database pool expansion | `complete` | YES (100%) | 1.0 (100%) |
| **`eval-case-004`** | Scenario 4: Transient Burst Recovery | Ingress request spike self-healed | Transient ingress burst | `complete` | YES (100%) | 1.0 (100%) |
| **`eval-case-005`** | Scenario 5: Insufficient Evidence | Zero anomalous logs or metrics | Inconclusive triage | `inconclusive` | YES (100%) | 1.0 (100%) |

---

## 3. Measured Baseline Results

```json
{
  "totalEvaluated": 5,
  "passedCount": 5,
  "groundingRate": 1.0,
  "top1Accuracy": 1.0,
  "top3Accuracy": 1.0,
  "unsupportedClaimRate": 0.0,
  "inconclusiveCorrectness": 1.0,
  "averageLatencyMs": 12,
  "evaluatedAt": "2026-10-31T06:33:24.135Z",
  "environment": "node_v24_test_harness"
}
```

### Invariant Regression Thresholds:
- **Minimum Grounding Rate:** $\ge 0.95$ (any run dropping below 95% fails CI).
- **Maximum Unsupported Claim Rate:** $\le 0.05$ (hallucination ceiling).
- **Inconclusive Correctness:** $1.0$ (Scenario 5 must strictly return `inconclusive`).

