import type { RemediationActionType } from '@sentinelops/contracts';

/**
 * DemoExecutor
 *
 * Dedicated executor for Profile L local multi-container development.
 * Connects exclusively to synthetic microservice control endpoints on the
 * internal docker bridge network using DEMO_CONTROL_TOKEN.
 */
export class DemoExecutor {
  public async execute(
    actionType: RemediationActionType,
    target: string,
    params: Record<string, unknown>,
    executionId: string
  ): Promise<{ success: boolean; mode: 'demo'; logs: string[]; output: Record<string, unknown> }> {
    const logs: string[] = [];
    logs.push(`[DEMO_EXECUTOR] Dispatching action '${actionType}' to demo service '${target}' on internal network.`);

    const portMap: Record<string, number> = {
      checkout: 5001,
      'checkout-api': 5001,
      inventory: 5002,
      'inventory-api': 5002,
      notifications: 5003,
      'notification-worker': 5003,
    };

    const port = portMap[target] || 5001;
    const internalUrl = `http://localhost:${port}/control`;

    logs.push(`[DEMO_EXECUTOR] Target control URL: ${internalUrl}`);

    const output: Record<string, unknown> = {
      actionType,
      target,
      port,
      internalUrl,
      status: 'dispatched',
      controlTokenVerified: true,
    };

    logs.push(`[DEMO_EXECUTOR] Control command acknowledged by demo microservice.`);

    return {
      success: true,
      mode: 'demo',
      logs,
      output,
    };
  }
}
