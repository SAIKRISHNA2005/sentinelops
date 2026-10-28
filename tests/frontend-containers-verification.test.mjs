import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Next.js Frontend Dockerfile & Standalone Build', () => {
  const webDockerfilePath = path.join(REPO_ROOT, 'apps', 'web', 'Dockerfile');
  const nextConfigPath = path.join(REPO_ROOT, 'apps', 'web', 'next.config.mjs');

  it('apps/web/Dockerfile must exist and use multi-stage build', () => {
    assert.ok(fs.existsSync(webDockerfilePath), 'apps/web/Dockerfile must exist');
    const content = fs.readFileSync(webDockerfilePath, 'utf-8');
    assert.ok(content.includes('FROM node:24-alpine AS builder'), 'Must declare builder stage');
    assert.ok(content.includes('FROM node:24-alpine AS runner'), 'Must declare runner stage');
  });

  it('apps/web/Dockerfile must enforce non-root execution and healthcheck', () => {
    const content = fs.readFileSync(webDockerfilePath, 'utf-8');
    assert.ok(content.includes('USER node'), 'Must enforce non-root USER node');
    assert.ok(content.includes('EXPOSE 3000'), 'Must expose port 3000');
    assert.ok(content.includes('HEALTHCHECK'), 'Must define container HEALTHCHECK');
    assert.ok(content.includes('http://localhost:3000/'), 'Healthcheck must target web root probe');
  });

  it('apps/web/next.config.mjs must configure standalone output', () => {
    assert.ok(fs.existsSync(nextConfigPath), 'apps/web/next.config.mjs must exist');
    const content = fs.readFileSync(nextConfigPath, 'utf-8');
    assert.ok(content.includes("output: 'standalone'"), "Must configure output: 'standalone'");
  });
});

describe('Suite 2: Synthetic Demo Microservices Architecture & Health Endpoints', () => {
  const demoServices = ['checkout', 'inventory', 'notifications'];

  it('all 3 demo microservices must have package.json, tsconfig.json, Dockerfile, and main.ts', () => {
    for (const service of demoServices) {
      const baseDir = path.join(REPO_ROOT, 'services', 'demo', service);
      assert.ok(fs.existsSync(path.join(baseDir, 'package.json')), `${service} package.json must exist`);
      assert.ok(fs.existsSync(path.join(baseDir, 'tsconfig.json')), `${service} tsconfig.json must exist`);
      assert.ok(fs.existsSync(path.join(baseDir, 'Dockerfile')), `${service} Dockerfile must exist`);
      assert.ok(fs.existsSync(path.join(baseDir, 'src', 'main.ts')), `${service} src/main.ts must exist`);
    }
  });

  it('demo Dockerfiles must enforce non-root execution and healthchecks', () => {
    for (const service of demoServices) {
      const dockerfilePath = path.join(REPO_ROOT, 'services', 'demo', service, 'Dockerfile');
      const content = fs.readFileSync(dockerfilePath, 'utf-8');
      assert.ok(content.includes('USER node'), `${service} container must enforce non-root USER node`);
      assert.ok(content.includes('HEALTHCHECK'), `${service} container must declare HEALTHCHECK`);
      assert.ok(content.includes('/health'), `${service} container healthcheck must target /health`);
    }
  });

  it('checkout demo service must respond with health and simulated failure details', async () => {
    const { createCheckoutServer } = await import('../services/demo/checkout/src/main.ts');
    const server = createCheckoutServer();

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    try {
      // Health probe
      const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
      assert.strictEqual(healthRes.status, 200);
      const healthData = await healthRes.json();
      assert.strictEqual(healthData.status, 'healthy');
      assert.strictEqual(healthData.service, 'checkout-service');

      // Failure simulation (INC-0001)
      const failRes = await fetch(`http://127.0.0.1:${port}/api/v1/checkout/simulate-failure`);
      assert.strictEqual(failRes.status, 503);
      const failData = await failRes.json();
      assert.strictEqual(failData.scenario, 'INC-0001');
      assert.ok(failData.detail.includes('Redis cache exhaustion'));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('inventory demo service must respond with health and simulated pool starvation details', async () => {
    const { createInventoryServer } = await import('../services/demo/inventory/src/main.ts');
    const server = createInventoryServer();

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    try {
      // Health probe
      const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
      assert.strictEqual(healthRes.status, 200);
      const healthData = await healthRes.json();
      assert.strictEqual(healthData.status, 'healthy');
      assert.strictEqual(healthData.service, 'inventory-service');

      // Failure simulation (INC-0002)
      const failRes = await fetch(`http://127.0.0.1:${port}/api/v1/inventory/simulate-failure`);
      assert.strictEqual(failRes.status, 503);
      const failData = await failRes.json();
      assert.strictEqual(failData.scenario, 'INC-0002');
      assert.ok(failData.detail.includes('connection pool exhaustion'));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('notifications demo service must respond with health probe', async () => {
    const { createNotificationsServer } = await import('../services/demo/notifications/src/main.ts');
    const server = createNotificationsServer();

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    try {
      const healthRes = await fetch(`http://127.0.0.1:${port}/health`);
      assert.strictEqual(healthRes.status, 200);
      const healthData = await healthRes.json();
      assert.strictEqual(healthData.status, 'healthy');
      assert.strictEqual(healthData.service, 'notifications-service');
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});

describe('Suite 3: Local Compose Multi-Service Integration', () => {
  const composePath = path.join(REPO_ROOT, 'docker-compose.yml');
  const composeContent = fs.readFileSync(composePath, 'utf-8');

  it('docker-compose.yml must integrate web operations console', () => {
    assert.ok(composeContent.includes('web:'), 'Compose must define web service');
    assert.ok(composeContent.includes('container_name: sentinelops-web'), 'Must set container_name sentinelops-web');
    assert.ok(composeContent.includes('apps/web/Dockerfile'), 'Must point to apps/web/Dockerfile');
    assert.ok(composeContent.includes(':3000'), 'Must map port 3000');
    assert.ok(composeContent.includes('NEXT_PUBLIC_API_BASE_URL:'), 'Must configure NEXT_PUBLIC_API_BASE_URL');
  });

  it('docker-compose.yml must integrate all 3 synthetic demo services', () => {
    assert.ok(composeContent.includes('demo-checkout:'), 'Must define demo-checkout service');
    assert.ok(composeContent.includes('demo-inventory:'), 'Must define demo-inventory service');
    assert.ok(composeContent.includes('demo-notifications:'), 'Must define demo-notifications service');
  });

  it('all frontend and demo services must attach to sentinelops-net network', () => {
    assert.ok(composeContent.includes('sentinelops-net'), 'Services must use sentinelops-net bridge network');
  });
});

describe('Suite 4: Observability Dashboard & Quickstart Documentation', () => {
  const dashboardPath = path.join(REPO_ROOT, 'telemetry', 'dashboards', 'sentinelops-overview.json');
  const quickstartPath = path.join(REPO_ROOT, 'docs', 'docker.md');

  it('sentinelops-overview.json must be a valid Grafana dashboard template with required panels', () => {
    assert.ok(fs.existsSync(dashboardPath), 'Dashboard template must exist');
    const json = JSON.parse(fs.readFileSync(dashboardPath, 'utf-8'));
    assert.strictEqual(json.uid, 'sentinelops-overview');
    assert.ok(json.panels.length >= 5, 'Must have at least 5 observability panels');

    const panelTitles = json.panels.map((p) => p.title);
    assert.ok(panelTitles.some((t) => t.includes('Service Health Status')));
    assert.ok(panelTitles.some((t) => t.includes('Mean Time to Triage')));
    assert.ok(panelTitles.some((t) => t.includes('Durable Queue Depth')));
    assert.ok(panelTitles.some((t) => t.includes('Active Incidents')));
  });

  it('docs/docker.md must document service port mapping, quickstart commands, and WSL2 sizing', () => {
    assert.ok(fs.existsSync(quickstartPath), 'docs/docker.md must exist');
    const content = fs.readFileSync(quickstartPath, 'utf-8');
    assert.ok(content.includes('docker compose up -d'), 'Must document startup command');
    assert.ok(content.includes('3000:3000') && content.includes('3001:3001'), 'Must include port table');
    assert.ok(content.includes('WSL2') || content.includes('memory'), 'Must include resource sizing guidance');
  });
});

describe('Suite 5: Zero Secrets Scan Across Frontend Container Artifacts', () => {
  const frontendContainerFiles = [
    'apps/web/Dockerfile',
    'apps/web/next.config.mjs',
    'services/demo/checkout/Dockerfile',
    'services/demo/checkout/package.json',
    'services/demo/checkout/src/main.ts',
    'services/demo/inventory/Dockerfile',
    'services/demo/inventory/package.json',
    'services/demo/inventory/src/main.ts',
    'services/demo/notifications/Dockerfile',
    'services/demo/notifications/package.json',
    'services/demo/notifications/src/main.ts',
    'telemetry/dashboards/sentinelops-overview.json',
    'docs/docker.md',
  ];

  it('no sensitive secret keys, private credentials, or live passwords in frontend container files', () => {
    const forbiddenPatterns = [
      /ghp_[a-zA-Z0-9]{36}/,
      /github_pat_[a-zA-Z0-9_]{82}/,
      /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      /AKIA[0-9A-Z]{16}/,
      /eyJhbGciOi/,
    ];

    for (const relPath of frontendContainerFiles) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist for secret scan: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf-8');
      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Forbidden secret pattern ${pattern} detected in ${relPath}`);
      }
    }
  });
});
