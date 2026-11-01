/**
 * AI Provider Settings & Health Diagnostic Service
 * Traceability: Spec §11.1, Task 9
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import {
  LlmProviderRouter,
  OpenRouterProvider,
  MockProvider,
} from '../../../../packages/agent-runtime/src/index.ts';
import type { ProviderConfigStatus } from '../contracts.ts';

export class SettingsService {
  private readonly router: LlmProviderRouter;

  constructor(router?: LlmProviderRouter) {
    if (router) {
      this.router = router;
    } else {
      const openRouter = new OpenRouterProvider();
      const mockProvider = new MockProvider('success');
      this.router = new LlmProviderRouter({
        providers: [openRouter, mockProvider],
      });
    }
  }

  public getProviderRouter(): LlmProviderRouter {
    return this.router;
  }

  public getProviderStatuses(): ProviderConfigStatus[] {
    // Sanitized: never exposes API keys or raw tokens
    return this.router.getProviderStatuses();
  }
}

