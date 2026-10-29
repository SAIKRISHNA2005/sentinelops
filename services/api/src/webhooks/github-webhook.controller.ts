/**
 * SentinelOps GitHub Webhook Controller
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { GitHubWebhookService } from './github-webhook.service.ts';

export class GitHubWebhookController {
  private webhookService: GitHubWebhookService;

  constructor(webhookService: GitHubWebhookService = new GitHubWebhookService()) {
    this.webhookService = webhookService;
  }

  public async handleWebhook(
    rawBody: string | Buffer,
    signatureHeader?: string,
    deliveryId?: string,
    eventType?: string,
  ) {
    return this.webhookService.processWebhook(
      rawBody,
      signatureHeader,
      deliveryId,
      eventType,
    );
  }
}
