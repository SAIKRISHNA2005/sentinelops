/**
 * SentinelOps GitHub App Webhook Service
 * Cryptographic HMAC SHA-256 signature verification, timing-safe comparison,
 * delivery deduplication, and deployment/change correlation.
 * Traceability: Spec §14, §15, Appendix F.1, Task 3A
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import crypto from 'node:crypto';
import { Redactor } from '../../../../packages/telemetry/src/index.ts';
import type { GitHubWebhookResponse } from '../contracts.ts';
import { TelemetryService } from '../telemetry/telemetry.service.ts';
import { AuditService } from '../audit/audit.service.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export class GitHubWebhookService {
  private processedDeliveries: Set<string> = new Set();
  private telemetryService: TelemetryService;
  private auditService: AuditService;

  constructor(
    telemetryService: TelemetryService = new TelemetryService(),
    auditService: AuditService = new AuditService(),
  ) {
    this.telemetryService = telemetryService;
    this.auditService = auditService;
  }

  /**
   * Cryptographically verifies GitHub webhook X-Hub-Signature-256 using timing-safe comparison.
   */
  public verifySignature(rawBody: string | Buffer, signatureHeader?: string): boolean {
    const secret = process.env.GITHUB_WEBHOOK_SECRET || process.env.WEBHOOK_SIGNING_SECRET || 'sentinelops_github_webhook_secret_default';

    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
      throw new ProblemDetailsError({
        status: 401,
        title: 'Unauthorized Webhook Signature',
        detail: 'Missing or malformed X-Hub-Signature-256 header.',
      });
    }

    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(rawBody);
    const expectedSignature = `sha256=${hmac.digest('hex')}`;

    const sigBuffer = Buffer.from(signatureHeader, 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      throw new ProblemDetailsError({
        status: 401,
        title: 'Invalid Webhook Signature',
        detail: 'X-Hub-Signature-256 does not match configured webhook secret.',
      });
    }

    return true;
  }

  /**
   * Processes GitHub webhook event with delivery idempotency.
   */
  public async processWebhook(
    rawBody: string | Buffer,
    signatureHeader?: string,
    deliveryId?: string,
    eventType?: string,
  ): Promise<GitHubWebhookResponse> {
    // 1. Mandatory cryptographic signature verification
    this.verifySignature(rawBody, signatureHeader);

    const delivery = deliveryId || crypto.randomUUID();
    const event = eventType || 'ping';

    // 2. Delivery deduplication (Idempotency)
    if (this.processedDeliveries.has(delivery)) {
      return {
        received: true,
        deliveryId: delivery,
        event,
        status: 'duplicate',
        summary: 'Delivery ID already processed; duplicate delivery ignored safely.',
      };
    }

    this.processedDeliveries.add(delivery);
    if (this.processedDeliveries.size > 5000) {
      const first = this.processedDeliveries.values().next().value;
      if (first) this.processedDeliveries.delete(first);
    }

    // 3. Parse JSON payload
    let payload: Record<string, unknown> = {};
    try {
      const bodyStr = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
      payload = bodyStr ? JSON.parse(bodyStr) : {};
    } catch {
      throw new ProblemDetailsError({
        status: 400,
        title: 'Malformed Payload',
        detail: 'Webhook body could not be parsed as valid JSON.',
      });
    }

    // 4. Sanitize payload via Redactor (never log/retain secrets or raw private tokens)
    const sanitizedPayload = Redactor.redactObject(payload) as Record<string, unknown>;

    // 5. Audit log webhook ingestion
    await this.auditService.recordAuditEvent({
      action: 'github.webhook_received' as any,
      actorId: 'github-webhook-delivery',
      actorRole: 'system',
      resourceType: 'system' as any,
      resourceId: `delivery:${delivery}`,
      details: {
        eventType: event,
        repository: (sanitizedPayload.repository as Record<string, unknown>)?.full_name || 'unknown',
      },
    });

    // 6. Handle specific event types
    if (event === 'ping') {
      return {
        received: true,
        deliveryId: delivery,
        event: 'ping',
        status: 'processed',
        summary: 'Ping verified successfully.',
      };
    }

    if (event === 'push') {
      const repository = (sanitizedPayload.repository as Record<string, unknown>)?.name as string || 'service';
      const commitSha = (sanitizedPayload.after as string) || (sanitizedPayload.head_commit as Record<string, unknown>)?.id as string || 'unknown';
      const ref = (sanitizedPayload.ref as string) || 'refs/heads/main';
      const pusher = (sanitizedPayload.pusher as Record<string, unknown>)?.name as string || 'git-author';

      // Record deployment change event
      await this.telemetryService.ingestDeployment({
        serviceName: repository,
        environment: ref.includes('main') ? 'production' : 'staging',
        version: commitSha.slice(0, 7),
        commitSha,
        repositoryName: (sanitizedPayload.repository as Record<string, unknown>)?.full_name as string || repository,
        deployedBy: pusher,
        status: 'completed',
        notes: `Push to ${ref}`,
      });

      return {
        received: true,
        deliveryId: delivery,
        event: 'push',
        status: 'processed',
        summary: `Push event for ${repository}@${commitSha.slice(0, 7)} ingested.`,
      };
    }

    if (event === 'workflow_run') {
      const workflowRun = sanitizedPayload.workflow_run as Record<string, unknown> || {};
      const repository = (sanitizedPayload.repository as Record<string, unknown>)?.name as string || 'service';
      const status = workflowRun.status as string;
      const conclusion = workflowRun.conclusion as string;
      const headSha = (workflowRun.head_sha as string) || 'unknown';

      if (conclusion === 'failure') {
        // Ingest high severity alert on failed deployment pipeline
        await this.telemetryService.ingestAlert({
          source: 'github-actions',
          ruleName: `WorkflowFailed:${workflowRun.name || 'CI'}`,
          deduplicationKey: `github:${repository}:${workflowRun.name}:${headSha}`,
          serviceName: repository,
          severity: 'high',
          summary: `GitHub Actions workflow "${workflowRun.name}" failed for commit ${headSha.slice(0, 7)}`,
        });
      }

      return {
        received: true,
        deliveryId: delivery,
        event: 'workflow_run',
        status: 'processed',
        summary: `Workflow run ${workflowRun.name} (${status}/${conclusion || 'in_progress'}) processed.`,
      };
    }

    if (event === 'deployment_status') {
      const deploymentStatus = sanitizedPayload.deployment_status as Record<string, unknown> || {};
      const deployment = sanitizedPayload.deployment as Record<string, unknown> || {};
      const repository = (sanitizedPayload.repository as Record<string, unknown>)?.name as string || 'service';

      await this.telemetryService.ingestDeployment({
        serviceName: repository,
        environment: (deployment.environment as 'production' | 'staging' | 'development') || 'production',
        version: ((deployment.sha as string) || 'unknown').slice(0, 7),
        commitSha: (deployment.sha as string) || 'unknown',
        repositoryName: (sanitizedPayload.repository as Record<string, unknown>)?.full_name as string || repository,
        status: deploymentStatus.state === 'success' ? 'completed' : deploymentStatus.state === 'failure' ? 'failed' : 'started',
        notes: deploymentStatus.description as string,
      });

      return {
        received: true,
        deliveryId: delivery,
        event: 'deployment_status',
        status: 'processed',
        summary: `Deployment status ${deploymentStatus.state} processed.`,
      };
    }

    return {
      received: true,
      deliveryId: delivery,
      event,
      status: 'processed',
      summary: `Event ${event} received and acknowledged.`,
    };
  }

  public getProcessedDeliveriesCount(): number {
    return this.processedDeliveries.size;
  }
}
