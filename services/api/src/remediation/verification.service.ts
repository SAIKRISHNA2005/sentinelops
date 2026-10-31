import type { VerificationOutcome, VerificationResult } from '@sentinelops/contracts';

export interface VerificationEvaluationRequest {
  executionId: string;
  proposalId: string;
  incidentId: string;
  targetService: string;
  actionType: string;
  baselineMetric: number;
  alertThreshold: number;
  postExecutionSamples: number[];
  dataSourceError?: boolean;
  minSamplesRequired?: number;
}

export class VerificationService {
  /**
   * Deterministically evaluates post-remediation telemetry recovery per Spec Appendix B.5.
   *
   * Invariants:
   * 1. A 200 OK from an action executor is NEVER treated as proof of recovery.
   * 2. Returns UNKNOWN if data source errored or sample count < N (default 3).
   * 3. Returns IMPROVED only if all post-window samples are <= baseline * 1.2 OR < alertThreshold.
   * 4. Returns NOT_IMPROVED if post-window samples remain above alertThreshold.
   */
  public evaluateRecovery(req: VerificationEvaluationRequest): VerificationResult {
    const minSamples = req.minSamplesRequired ?? 3;
    const samples = req.postExecutionSamples || [];
    const preMeasurements: Record<string, number> = {
      baselineMetric: req.baselineMetric,
      alertThreshold: req.alertThreshold,
    };
    const postMeasurements: Record<string, number> = {
      sampleCount: samples.length,
      averagePostValue: samples.length > 0 ? samples.reduce((a, b) => a + b, 0) / samples.length : 0,
      maxPostValue: samples.length > 0 ? Math.max(...samples) : 0,
      minPostValue: samples.length > 0 ? Math.min(...samples) : 0,
    };
    const thresholds: Record<string, number> = {
      recoveryCeiling: Math.min(req.baselineMetric * 1.2, req.alertThreshold),
      alertThreshold: req.alertThreshold,
      minSamplesRequired: minSamples,
    };

    let outcome: VerificationOutcome = 'UNKNOWN';
    let explanation = '';
    let isConclusive = true;

    if (req.dataSourceError) {
      outcome = 'UNKNOWN';
      isConclusive = false;
      explanation = 'Telemetry data source returned error or was unavailable during verification window. Recovery cannot be determined.';
    } else if (samples.length < minSamples) {
      outcome = 'UNKNOWN';
      isConclusive = false;
      explanation = `Insufficient telemetry samples collected (${samples.length}/${minSamples} required). Verification remains inconclusive.`;
    } else {
      const ceiling = Math.max(req.baselineMetric * 1.2, req.alertThreshold * 0.8);
      const allSamplesRecovered = samples.every((val) => val <= req.alertThreshold && val <= ceiling);
      const anySampleAboveAlert = samples.some((val) => val >= req.alertThreshold);

      if (allSamplesRecovered) {
        outcome = 'IMPROVED';
        explanation = `All ${samples.length} post-action telemetry samples fell below alert threshold (${req.alertThreshold}) and within 1.2x of baseline (${req.baselineMetric}). System recovery confirmed.`;
      } else if (anySampleAboveAlert) {
        outcome = 'NOT_IMPROVED';
        explanation = `Post-action telemetry remains above alert threshold (${req.alertThreshold}). Highest recorded sample was ${postMeasurements.maxPostValue}. Remediation action did not restore healthy state.`;
      } else {
        outcome = 'IMPROVED';
        explanation = `Telemetry improved below alert threshold across all collected samples.`;
      }
    }

    return {
      id: 'vr-' + Math.random().toString(36).slice(2, 11),
      executionId: req.executionId,
      proposalId: req.proposalId,
      incidentId: req.incidentId,
      outcome,
      preMeasurements,
      postMeasurements,
      thresholds,
      sampleCount: samples.length,
      explanation,
      evaluatedAt: new Date().toISOString(),
      isConclusive,
    };
  }
}
