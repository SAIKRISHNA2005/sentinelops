/**
 * SentinelOps Telemetry Ingestion, Redactor, Alert Routing & GitHub Webhook Verification Suite
 * Traceability: Spec §14, §15, Appendix E.2, E.5, F.1, Task 3A
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { Redactor } from '../packages/telemetry/src/redactor.ts';
import { TelemetryService } from '../services/api/src/telemetry/telemetry.service.ts';
import { GitHubWebhookService } from '../services/api/src/webhooks/github-webhook.service.ts';
import { IncidentsService } from '../services/api/src/incidents/incidents.service.ts';
import { ServicesCatalogService } from '../services/api/src/services-catalog/services.service.ts';
import { ProblemDetailsError } from '../services/api/src/common/filters/problem-details-exception.filter.ts';

const REPO_ROOT = process.cwd();

describe('Suite 1: Sensitive Data Redactor Engine (Spec Appendix F.1)', () => {
  it('should redact JWT tokens', () => {
    const rawJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const text = `User authenticated with token: ${rawJwt}`;
    const redacted = Redactor.redactString(text);
    assert.ok(!redacted.includes(rawJwt));
    assert.ok(redacted.includes('[REDACTED_JWT]'));
  });

  it('should redact AWS Access Key IDs and GitHub tokens', () => {
    const awsKey = 'AKIAIOSFODNN7EXAMPLE';
    const ghToken = 'ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const text = `Credentials: AWS=${awsKey}, GitHub=${ghToken}`;
    const redacted = Redactor.redactString(text);
    assert.ok(!redacted.includes(awsKey));
    assert.ok(!redacted.includes(ghToken));
    assert.ok(redacted.includes('[REDACTED_AWS_KEY]'));
    assert.ok(redacted.includes('[REDACTED_GITHUB_TOKEN]'));
  });

  it('should redact email addresses and database connection strings', () => {
    const email = 'responder.ops@sentinelops.test';
    const dbUri = 'postgres://admin:superSecretPassword123@db.internal:5432/sentinelops_prod';
    const text = `Contact ${email} regarding database connection ${dbUri}`;
    const redacted = Redactor.redactString(text);
    assert.ok(!redacted.includes(email));
    assert.ok(!redacted.includes('superSecretPassword123'));
    assert.ok(redacted.includes('[REDACTED_EMAIL]'));
    assert.ok(redacted.includes('[REDACTED_URI]'));
  });

  it('should redact valid credit card numbers using Luhn algorithm', () => {
    // Valid Visa test card (passes Luhn)
    const validCard = '4111-1111-1111-1111';
    const text = `Payment card: ${validCard}`;
    const redacted = Redactor.redactString(text);
    assert.ok(!redacted.includes(validCard));
    assert.ok(redacted.includes('[REDACTED_CARD]'));

    // Arbitrary number sequence that does NOT pass Luhn should remain unredacted
    const nonCard = '1234-5678-9012-3456';
    const nonCardRedacted = Redactor.redactString(`Serial number: ${nonCard}`);
    assert.ok(nonCardRedacted.includes(nonCard));
  });

  it('should sanitize script injection patterns', () => {
    const script = '<script>alert("xss")</script>';
    const text = `Payload received: ${script}`;
    const redacted = Redactor.redactString(text);
    assert.ok(!redacted.includes(script));
    assert.ok(redacted.includes('[REDACTED_SCRIPT]'));
  });

  it('should recursively redact objects and arrays', () => {
    const payload = {
      user: {
        email: 'ops@sentinelops.test',
        authToken: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlF5mJ8v7U0M',
      },
      metadata: [
        { connection: 'redis://default:topSecretPass@cache.internal:6379' },
        { plainValue: 'hello world' },
      ],
      password: 'superPlainTextPassword',
    };

    const redacted = Redactor.redactObject(payload);
    assert.equal(redacted.user.email, '[REDACTED_EMAIL]');
    assert.equal(redacted.user.authToken, '[REDACTED]');
    assert.equal(redacted.metadata[0].connection, '[REDACTED_URI]');
    assert.equal(redacted.metadata[1].plainValue, 'hello world');
    assert.equal(redacted.password, '[REDACTED]');
  });
});

describe('Suite 2: Telemetry Ingestion Endpoints & Safeguards', () => {
  it('should reject missing or invalid X-Ingestion-Token header', () => {
    const service = new TelemetryService();

    assert.throws(
      () => service.validateIngestionToken(undefined),
      (err) => err instanceof ProblemDetailsError && err.status === 401,
    );

    assert.throws(
      () => service.validateIngestionToken('invalid-token-123'),
      (err) => err instanceof ProblemDetailsError && err.status === 403,
    );
  });

  it('should reject batch sizes exceeding INGEST_MAX_BATCH_EVENTS (500)', async () => {
    const service = new TelemetryService();
    const oversizedBatch = {
      events: Array.from({ length: 501 }, (_, i) => ({
        timestamp: new Date().toISOString(),
        level: 'info',
        service: 'checkout-service',
        message: `Event message ${i}`,
      })),
    };

    await assert.rejects(
      () => service.ingestLogs(oversizedBatch, 5000),
      (err) => err instanceof ProblemDetailsError && err.status === 400 && err.title === 'Batch Size Exceeded',
    );
  });

  it('should reject payloads exceeding 1MB (413 Payload Too Large)', async () => {
    const service = new TelemetryService();
    const batch = { events: [] };
    const oversizedBytes = 1048577; // 1MB + 1 byte

    await assert.rejects(
      () => service.ingestLogs(batch, oversizedBytes),
      (err) => err instanceof ProblemDetailsError && err.status === 413 && err.title === 'Payload Too Large',
    );
  });

  it('should normalize severity, deduplicate identical logs, and redact before storing', async () => {
    const service = new TelemetryService();
    const timestamp = '2026-10-29T12:00:00.000Z';
    const batch = {
      events: [
        {
          timestamp,
          level: 'ERROR',
          service: 'checkout-service',
          message: 'Failed to process order for user user@sentinelops.test',
        },
        // Duplicate event with same service, timestamp, message
        {
          timestamp,
          level: 'error',
          service: 'checkout-service',
          message: 'Failed to process order for user user@sentinelops.test',
        },
      ],
    };

    const result = await service.ingestLogs(batch, 500);
    assert.equal(result.accepted, 1);
    assert.equal(result.duplicate, 1);
    assert.equal(result.rejected, 0);
  });

  it('should enforce rate limits per client token', () => {
    const service = new TelemetryService();
    const clientId = 'test-client-token';

    // 60 allowed requests
    for (let i = 0; i < 60; i++) {
      assert.doesNotThrow(() => service.checkRateLimit(clientId));
    }

    // 61st request in same window throws 429
    assert.throws(
      () => service.checkRateLimit(clientId),
      (err) => err instanceof ProblemDetailsError && err.status === 429 && err.title === 'Too Many Requests',
    );
  });
});

describe('Suite 3: Alert Ingestion, Deduplication & Incident Routing', () => {
  it('should create new incident when no active incident exists for the service', async () => {
    const incidentsService = new IncidentsService();
    const telemetryService = new TelemetryService(incidentsService);

    const alert = {
      source: 'prometheus',
      ruleName: 'HighP99Latency',
      deduplicationKey: 'inventory-service:HighP99Latency:critical',
      serviceName: 'inventory-service',
      severity: 'critical',
      summary: 'Inventory service P99 latency exceeded 2000ms threshold.',
    };

    const result = await telemetryService.ingestAlert(alert);
    assert.equal(result.accepted, 1);
    assert.equal(result.action, 'created');
    assert.ok(result.incidentId);
    assert.ok(result.incidentNumber.startsWith('INC-'));

    // Check incident was created with matching severity
    const createdIncident = await incidentsService.getIncidentById(result.incidentId);
    assert.equal(createdIncident.severity, 'critical');
    assert.equal(createdIncident.status, 'open');
  });

  it('should link alert to existing active incident and deduplicate repeated alerts', async () => {
    const incidentsService = new IncidentsService();
    const telemetryService = new TelemetryService(incidentsService);

    // Create an active incident for payment-service
    const incident = await incidentsService.createIncident({
      title: 'payment-service Gateway Timeout',
      severity: 'critical',
      environment: 'production',
      serviceId: crypto.randomUUID(),
      description: 'Active outage on payment service',
    });

    const alert = {
      source: 'prometheus',
      ruleName: 'ErrorRateSpike',
      deduplicationKey: 'payment-service:ErrorRateSpike:critical',
      serviceName: 'payment-service',
      severity: 'critical',
      summary: '5xx errors on payment service exceeded 15%',
    };

    // First alert links to existing active incident
    const linkResult = await telemetryService.ingestAlert(alert);
    assert.equal(linkResult.accepted, 1);
    assert.equal(linkResult.action, 'linked');
    assert.equal(linkResult.incidentId, incident.id);

    // Second repeated alert within dedupe window returns deduplicated
    const dupResult = await telemetryService.ingestAlert(alert);
    assert.equal(dupResult.accepted, 1);
    assert.equal(dupResult.action, 'deduplicated');
    assert.equal(dupResult.incidentId, incident.id);
  });
});

describe('Suite 4: Deployment Ingestion & Timeline Correlation', () => {
  it('should record deployment and attach note to active incident timeline', async () => {
    const incidentsService = new IncidentsService();
    const telemetryService = new TelemetryService(incidentsService);

    // Create active incident for auth-service
    const incident = await incidentsService.createIncident({
      title: 'auth-service degraded',
      severity: 'high',
      environment: 'production',
      serviceId: crypto.randomUUID(),
      description: 'High response latency on auth verify endpoint',
    });

    const deployment = {
      serviceName: 'auth-service',
      environment: 'production',
      version: 'v1.4.2',
      commitSha: 'd3b07384a1e944b78994514210a4465544000000',
      repositoryName: 'org/auth-service',
      deployedBy: 'ci-bot',
      status: 'completed',
      notes: 'Canary rollout completed',
    };

    const depResult = await telemetryService.ingestDeployment(deployment);
    assert.equal(depResult.status, 'completed');
    assert.equal(depResult.linkedIncidentId, incident.id);

    // Verify timeline event was appended to incident
    const events = await incidentsService.getTimelineEvents(incident.id);
    const depEvent = events.find((e) => e.description.includes('Deployment Event'));
    assert.ok(depEvent);
    assert.ok(depEvent.description.includes('v1.4.2'));
    assert.ok(depEvent.description.includes('d3b0738'));
  });
});

describe('Suite 5: GitHub App Webhook Signature & Controller', () => {
  const secret = process.env.GITHUB_WEBHOOK_SECRET || process.env.WEBHOOK_SIGNING_SECRET || 'sentinelops_github_webhook_secret_default';

  function signPayload(payloadStr, secretKey = secret) {
    const hmac = crypto.createHmac('sha256', secretKey);
    hmac.update(payloadStr);
    return `sha256=${hmac.digest('hex')}`;
  }

  it('should successfully verify valid HMAC SHA-256 signature and process ping', async () => {
    const webhookService = new GitHubWebhookService();
    const rawBody = JSON.stringify({ zen: 'Keep it logically awesome.' });
    const signature = signPayload(rawBody);

    const result = await webhookService.processWebhook(rawBody, signature, 'delivery-101', 'ping');
    assert.equal(result.received, true);
    assert.equal(result.status, 'processed');
    assert.equal(result.event, 'ping');
  });

  it('should reject missing or malformed signature header with 401 Unauthorized', async () => {
    const webhookService = new GitHubWebhookService();
    const rawBody = JSON.stringify({ zen: 'test' });

    await assert.rejects(
      () => webhookService.processWebhook(rawBody, undefined, 'delivery-102', 'ping'),
      (err) => err instanceof ProblemDetailsError && err.status === 401 && err.title === 'Unauthorized Webhook Signature',
    );

    await assert.rejects(
      () => webhookService.processWebhook(rawBody, 'invalid-format-without-sha256', 'delivery-102', 'ping'),
      (err) => err instanceof ProblemDetailsError && err.status === 401,
    );
  });

  it('should reject tampered payload or incorrect secret with 401 Unauthorized', async () => {
    const webhookService = new GitHubWebhookService();
    const originalBody = JSON.stringify({ ref: 'refs/heads/main' });
    const signature = signPayload(originalBody);

    // Tampered payload with original signature
    const tamperedBody = JSON.stringify({ ref: 'refs/heads/malicious-branch' });

    await assert.rejects(
      () => webhookService.processWebhook(tamperedBody, signature, 'delivery-103', 'push'),
      (err) => err instanceof ProblemDetailsError && err.status === 401 && err.title === 'Invalid Webhook Signature',
    );

    // Original body signed with wrong secret
    const wrongSignature = signPayload(originalBody, 'wrong-secret-key');
    await assert.rejects(
      () => webhookService.processWebhook(originalBody, wrongSignature, 'delivery-104', 'push'),
      (err) => err instanceof ProblemDetailsError && err.status === 401,
    );
  });

  it('should deduplicate repeated delivery IDs idempotently', async () => {
    const webhookService = new GitHubWebhookService();
    const rawBody = JSON.stringify({ action: 'test' });
    const signature = signPayload(rawBody);
    const deliveryId = 'duplicate-delivery-uuid-999';

    // First delivery processes
    const first = await webhookService.processWebhook(rawBody, signature, deliveryId, 'ping');
    assert.equal(first.status, 'processed');

    // Second delivery with same delivery ID returns duplicate
    const second = await webhookService.processWebhook(rawBody, signature, deliveryId, 'ping');
    assert.equal(second.status, 'duplicate');
  });

  it('should process push event and workflow_run failure', async () => {
    const webhookService = new GitHubWebhookService();

    const pushPayload = JSON.stringify({
      repository: { name: 'checkout-service', full_name: 'org/checkout-service' },
      after: 'e944b78994514210a44655440000000000000000',
      ref: 'refs/heads/main',
      pusher: { name: 'developer-jane' },
    });
    const pushSig = signPayload(pushPayload);

    const pushResult = await webhookService.processWebhook(pushPayload, pushSig, 'del-push-1', 'push');
    assert.equal(pushResult.status, 'processed');
    assert.equal(pushResult.event, 'push');

    const workflowPayload = JSON.stringify({
      repository: { name: 'checkout-service', full_name: 'org/checkout-service' },
      workflow_run: {
        name: 'Deployment Canary',
        status: 'completed',
        conclusion: 'failure',
        head_sha: 'e944b78994514210a44655440000000000000000',
      },
    });
    const wfSig = signPayload(workflowPayload);

    const wfResult = await webhookService.processWebhook(workflowPayload, wfSig, 'del-wf-1', 'workflow_run');
    assert.equal(wfResult.status, 'processed');
    assert.equal(wfResult.event, 'workflow_run');
  });
});

describe('Suite 6: Zero Secrets Scan Across Telemetry & Webhook Files', () => {
  it('zero secrets present in newly introduced telemetry, webhook and migration files', () => {
    const targetFiles = [
      'packages/telemetry/src/redactor.ts',
      'packages/telemetry/src/index.ts',
      'packages/contracts/src/telemetry.ts',
      'services/api/src/telemetry/telemetry.service.ts',
      'services/api/src/telemetry/telemetry.controller.ts',
      'services/api/src/telemetry/telemetry.module.ts',
      'services/api/src/webhooks/github-webhook.service.ts',
      'services/api/src/webhooks/github-webhook.controller.ts',
      'services/api/src/webhooks/webhooks.module.ts',
      'database/migrations/006_telemetry_and_webhooks.sql',
    ];

    const forbiddenPatterns = [
      /ghp_[0-9a-zA-Z]{36}/,
      /AKIA[0-9A-Z]{16}/,
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    ];

    for (const relPath of targetFiles) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');

      // We exclude regex definition lines in redactor.ts
      if (relPath.includes('redactor.ts')) continue;

      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Found forbidden pattern in ${relPath}`);
      }
    }
  });
});
