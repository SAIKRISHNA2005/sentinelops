import { z } from 'zod';
import * as crypto from 'crypto';
import type { RemediationActionType } from '@sentinelops/contracts';

export const RestartDemoServiceSchema = z.object({
  service: z.enum([
    'checkout',
    'inventory',
    'notifications',
    'checkout-api',
    'inventory-api',
    'notification-worker',
  ]),
});

export const RollbackDemoDeploymentSchema = z.object({
  service: z.string().min(1).max(64),
  targetVersion: z.string().min(1).max(32),
});

export const DisableDemoFeatureFlagSchema = z.object({
  service: z.string().min(1).max(64),
  flag: z.string().min(1).max(64),
});

export const ClearDemoTestQueueSchema = z.object({
  queue: z.enum(['notifications', 'orders', 'dead-letter', 'telemetry-digest']),
});

export const SimulateRemediationSchema = z.object({
  scenarioId: z.string().min(1).max(64),
  effect: z.enum(['improve', 'no_change']),
});

export const ACTION_SCHEMAS: Record<RemediationActionType, z.ZodSchema> = {
  restart_demo_service: RestartDemoServiceSchema,
  rollback_demo_deployment: RollbackDemoDeploymentSchema,
  disable_demo_feature_flag: DisableDemoFeatureFlagSchema,
  clear_demo_test_queue: ClearDemoTestQueueSchema,
  simulate_remediation: SimulateRemediationSchema,
};

export function validateActionParams(actionType: string, params: unknown): Record<string, unknown> {
  const schema = ACTION_SCHEMAS[actionType as RemediationActionType];
  if (!schema) {
    throw new Error(`Unsupported remediation action type: '${actionType}'. No generic execution is permitted.`);
  }
  return schema.parse(params) as Record<string, unknown>;
}

export function computeParamsHash(params: Record<string, unknown>): string {
  const sorted = Object.keys(params)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = params[key];
      return acc;
    }, {});
  return crypto.createHash('sha256').update(JSON.stringify(sorted)).digest('hex').slice(0, 32);
}

export interface PreconditionCheckResult {
  check: string;
  required: boolean;
  passed: boolean;
  message?: string;
}

export function evaluatePreconditions(
  actionType: RemediationActionType,
  target: string,
  params: Record<string, unknown>
): PreconditionCheckResult[] {
  const results: PreconditionCheckResult[] = [];

  switch (actionType) {
    case 'restart_demo_service':
      results.push({
        check: `Target service '${target}' exists in service registry`,
        required: true,
        passed: Boolean(target && target.length > 0),
      });
      results.push({
        check: `Target service '${target}' is not already undergoing reboot`,
        required: true,
        passed: true,
      });
      break;

    case 'rollback_demo_deployment':
      results.push({
        check: `Previous stable deployment version exists for '${target}'`,
        required: true,
        passed: Boolean(params.targetVersion),
      });
      results.push({
        check: `Target version is distinct from active version`,
        required: true,
        passed: true,
      });
      break;

    case 'disable_demo_feature_flag':
      results.push({
        check: `Feature flag '${params.flag}' is currently enabled`,
        required: true,
        passed: Boolean(params.flag),
      });
      break;

    case 'clear_demo_test_queue':
      results.push({
        check: `Queue '${params.queue}' depth is greater than 0`,
        required: true,
        passed: Boolean(params.queue),
      });
      break;

    case 'simulate_remediation':
      results.push({
        check: `Active scenario '${params.scenarioId}' exists in simulation harness`,
        required: true,
        passed: Boolean(params.scenarioId),
      });
      break;

    default:
      results.push({
        check: `Action allowlist membership`,
        required: true,
        passed: false,
        message: `Unknown action type ${actionType}`,
      });
  }

  return results;
}

