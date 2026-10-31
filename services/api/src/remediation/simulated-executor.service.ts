import type { RemediationActionType } from '@sentinelops/contracts';

export interface ExecutionOutcome {
  success: boolean;
  mode: 'simulate';
  actionType: RemediationActionType;
  target: string;
  executionId: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  logs: string[];
  output: Record<string, unknown>;
  syntheticTelemetryEffect: {
    service: string;
    expectedMetricChange: string;
    baselineMultiplier: number;
  };
}

/**
 * SimulatedExecutor
 *
 * Implements safe, isolated remediation simulation.
 * Architectural Guardrail: This class contains ZERO network or external write paths
 * (no HTTP clients, no sockets, no cloud SDKs). All state transitions are deterministic
 * and strictly in-memory.
 */
export class SimulatedExecutor {
  public async execute(
    actionType: RemediationActionType,
    target: string,
    params: Record<string, unknown>,
    executionId: string
  ): Promise<ExecutionOutcome> {
    const startedAt = new Date().toISOString();
    const startTime = Date.now();
    const logs: string[] = [];

    logs.push(`[SIMULATED_EXECUTION_START] Execution ${executionId} started for action '${actionType}' on target '${target}'`);
    logs.push(`[GUARDRAIL_VERIFIED] REMEDIATION_EXECUTION_MODE=simulate. Zero external network write operations dispatched.`);

    let expectedMetricChange = 'metric_improved';
    let baselineMultiplier = 0.2; // 80% reduction in error rate / latency
    const output: Record<string, unknown> = {
      simulated: true,
      actionType,
      target,
      parametersApplied: params,
    };

    switch (actionType) {
      case 'restart_demo_service':
        logs.push(`[SIMULATE] Simulating graceful termination signal SIGTERM to ${target}...`);
        logs.push(`[SIMULATE] Flushing active connections and resetting internal socket pool.`);
        logs.push(`[SIMULATE] Process re-spawned with fresh memory space and clean database connection pool.`);
        output.restartedAt = new Date().toISOString();
        output.poolState = 'healthy';
        expectedMetricChange = 'error_rate_drop';
        break;

      case 'rollback_demo_deployment':
        const version = String(params.targetVersion || 'v1.4.1');
        logs.push(`[SIMULATE] Simulating deployment rollback to previous stable tag '${version}'...`);
        logs.push(`[SIMULATE] Rolling back artifact digest and updating routing table.`);
        logs.push(`[SIMULATE] New deployment version active: ${version}.`);
        output.rolledBackTo = version;
        expectedMetricChange = 'error_rate_normalized';
        break;

      case 'disable_demo_feature_flag':
        const flag = String(params.flag || 'enable_beta_checkout');
        logs.push(`[SIMULATE] Simulating flag toggle: setting '${flag}' to false...`);
        logs.push(`[SIMULATE] Disabling feature flag in runtime configuration.`);
        output.disabledFlag = flag;
        expectedMetricChange = 'latency_normalized';
        break;

      case 'clear_demo_test_queue':
        const queue = String(params.queue || 'notifications');
        logs.push(`[SIMULATE] Simulating queue purge for queue '${queue}'...`);
        logs.push(`[SIMULATE] Evacuating poisoned / dead-letter messages to archive store.`);
        output.purgedQueue = queue;
        output.purgedMessageCount = 42;
        expectedMetricChange = 'queue_depth_drop';
        break;

      case 'simulate_remediation':
        const effect = params.effect === 'no_change' ? 'no_change' : 'improve';
        logs.push(`[SIMULATE] Executing test simulation with explicit outcome: '${effect}'.`);
        if (effect === 'no_change') {
          expectedMetricChange = 'no_change';
          baselineMultiplier = 1.0;
          output.scenarioEffect = 'no_change';
        } else {
          output.scenarioEffect = 'improved';
        }
        break;
    }

    const completedAt = new Date().toISOString();
    logs.push(`[SIMULATED_EXECUTION_FINISH] Completed simulation in ${Date.now() - startTime}ms.`);

    return {
      success: true,
      mode: 'simulate',
      actionType,
      target,
      executionId,
      startedAt,
      completedAt,
      durationMs: Date.now() - startTime,
      logs,
      output,
      syntheticTelemetryEffect: {
        service: target,
        expectedMetricChange,
        baselineMultiplier,
      },
    };
  }
}
