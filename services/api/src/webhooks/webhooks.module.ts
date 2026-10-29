/**
 * SentinelOps Webhooks Module
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { GitHubWebhookController } from './github-webhook.controller.ts';
import { GitHubWebhookService } from './github-webhook.service.ts';

export class WebhooksModule {
  public static readonly controllers = [GitHubWebhookController];
  public static readonly providers = [GitHubWebhookService];
}

