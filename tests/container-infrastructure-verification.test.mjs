import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Dockerfile Definitions & Non-Root Security Context', () => {
  const apiDockerfilePath = path.join(REPO_ROOT, 'services', 'api', 'Dockerfile');
  const workerDockerfilePath = path.join(REPO_ROOT, 'services', 'worker', 'Dockerfile');

  it('services/api/Dockerfile must exist and use multi-stage build', () => {
    assert.ok(fs.existsSync(apiDockerfilePath), 'services/api/Dockerfile must exist');
    const content = fs.readFileSync(apiDockerfilePath, 'utf-8');
    assert.ok(content.includes('FROM node:24-alpine AS builder'), 'Must define builder stage');
    assert.ok(content.includes('FROM node:24-alpine AS runner'), 'Must define runner stage');
  });

  it('services/api/Dockerfile must enforce non-root execution and healthcheck', () => {
    const content = fs.readFileSync(apiDockerfilePath, 'utf-8');
    assert.ok(content.includes('USER node'), 'API container must enforce non-root USER node');
    assert.ok(content.includes('EXPOSE 3001'), 'API container must expose port 3001');
    assert.ok(content.includes('HEALTHCHECK'), 'API container must declare HEALTHCHECK');
    assert.ok(content.includes('/health/liveness'), 'Healthcheck must target /health/liveness probe');
  });

  it('services/worker/Dockerfile must exist and enforce non-root execution', () => {
    assert.ok(fs.existsSync(workerDockerfilePath), 'services/worker/Dockerfile must exist');
    const content = fs.readFileSync(workerDockerfilePath, 'utf-8');
    assert.ok(content.includes('FROM node:24-alpine AS builder'), 'Must define builder stage');
    assert.ok(content.includes('FROM node:24-alpine AS runner'), 'Must define runner stage');
    assert.ok(content.includes('USER node'), 'Worker container must enforce non-root USER node');
  });
});

describe('Suite 2: Docker Compose Topology & Profile L Configuration', () => {
  const composePath = path.join(REPO_ROOT, 'docker-compose.yml');

  it('docker-compose.yml must exist and define Profile L core services', () => {
    assert.ok(fs.existsSync(composePath), 'docker-compose.yml must exist');
    const content = fs.readFileSync(composePath, 'utf-8');
    assert.ok(content.includes('postgres:'), 'Must configure postgres service');
    assert.ok(content.includes('redis:'), 'Must configure redis service');
    assert.ok(content.includes('api:'), 'Must configure api service');
    assert.ok(content.includes('worker:'), 'Must configure worker service');
  });

  it('postgres service must configure Alpine image, migration mount, and healthcheck', () => {
    const content = fs.readFileSync(composePath, 'utf-8');
    assert.ok(content.includes('image: postgres:16-alpine'), 'Must use postgres:16-alpine image');
    assert.ok(content.includes('./database/migrations:/docker-entrypoint-initdb.d:ro'), 'Must mount migration SQL scripts');
    assert.ok(content.includes('pg_isready -U postgres -d sentinelops'), 'Must configure pg_isready healthcheck');
    assert.ok(content.includes('postgres_data:'), 'Must define persistent postgres volume');
  });

  it('redis service must configure Alpine image, appendonly mode, and healthcheck', () => {
    const content = fs.readFileSync(composePath, 'utf-8');
    assert.ok(content.includes('image: redis:7-alpine'), 'Must use redis:7-alpine image');
    assert.ok(content.includes('--appendonly') && content.includes('yes'), 'Must enable redis appendonly persistence');
    assert.ok(content.includes('redis-cli') && content.includes('ping'), 'Must configure redis-cli ping healthcheck');
    assert.ok(content.includes('redis_data:'), 'Must define persistent redis volume');
  });

  it('api and worker services must declare dependencies on healthy datastores', () => {
    const content = fs.readFileSync(composePath, 'utf-8');
    assert.ok(content.includes('services/api/Dockerfile'), 'API service must point to services/api/Dockerfile');
    assert.ok(content.includes('services/worker/Dockerfile'), 'Worker service must point to services/worker/Dockerfile');
    assert.ok(content.includes('condition: service_healthy'), 'Must depend on healthy datastore services');
    assert.ok(content.includes('sentinelops-net:'), 'Must attach services to internal bridge network');
  });
});

describe('Suite 3: Worker Process Implementation & Queue Invariants (ADR-002)', () => {
  const workerPkgPath = path.join(REPO_ROOT, 'services', 'worker', 'package.json');
  const workerServicePath = path.join(REPO_ROOT, 'services', 'worker', 'src', 'worker.service.ts');
  const workerMainPath = path.join(REPO_ROOT, 'services', 'worker', 'src', 'main.ts');

  it('services/worker/package.json must be configured as ES module with strip-types script', () => {
    assert.ok(fs.existsSync(workerPkgPath), 'services/worker/package.json must exist');
    const pkg = JSON.parse(fs.readFileSync(workerPkgPath, 'utf-8'));
    assert.strictEqual(pkg.name, '@sentinelops/worker');
    assert.strictEqual(pkg.type, 'module');
    assert.ok(pkg.scripts.start.includes('--experimental-strip-types'), 'Start script must use experimental-strip-types');
  });

  it('WorkerService must adhere to ADR-002 (PostgreSQL SKIP LOCKED, Zero BullMQ)', async () => {
    const content = fs.readFileSync(workerServicePath, 'utf-8');
    assert.ok(!content.includes('bullmq'), 'Must NOT import or reference BullMQ (violates ADR-002)');
    assert.ok(content.includes('SKIP LOCKED'), 'Must document or use PostgreSQL SKIP LOCKED queue strategy');
    assert.ok(content.includes('workerEnabled'), 'Must respect workerEnabled flag (Profile H vs L)');
  });

  it('WorkerService can be instantiated and respects disabled status when WORKER_ENABLED=false', async () => {
    const { WorkerService } = await import('../services/worker/src/worker.service.ts');

    const disabledWorker = new WorkerService({
      workerEnabled: false,
      profile: 'hosted_fixture',
    });

    const status = disabledWorker.getStatus();
    assert.strictEqual(status.workerEnabled, false);
    assert.strictEqual(status.profile, 'hosted_fixture');
    assert.strictEqual(status.isRunning, false);
  });

  it('WorkerService processes jobs with simulated remediation invariant', async () => {
    const { WorkerService } = await import('../services/worker/src/worker.service.ts');

    const worker = new WorkerService({
      workerEnabled: true,
      profile: 'local_compose',
    });

    const mockJob = {
      id: 'job-550e8400-e29b-41d4-a716-446655440001',
      type: 'remediation_simulation',
      status: 'queued',
      priority: 1,
      attempts: 0,
      payload: { action: 'simulate_cache_flush', target: 'redis-master' },
      createdAt: '2026-10-28T14:00:00Z',
      updatedAt: '2026-10-28T14:00:00Z',
    };

    const completed = await worker.processJob(mockJob);
    assert.strictEqual(completed.status, 'completed');
    assert.strictEqual(completed.attempts, 1);
    assert.ok(completed.completedAt, 'Must set completedAt timestamp');
  });

  it('Worker entrypoint must register SIGTERM and SIGINT signal handlers', () => {
    const content = fs.readFileSync(workerMainPath, 'utf-8');
    assert.ok(content.includes("process.on('SIGTERM'"), 'Must handle SIGTERM');
    assert.ok(content.includes("process.on('SIGINT'"), 'Must handle SIGINT');
  });
});

describe('Suite 4: Scope Non-Interference', () => {
  it('Sai Krishnaa must not implement Shylesh Kumar scope (Next.js Dockerfile, demo services)', () => {
    const webDockerfilePath = path.join(REPO_ROOT, 'apps', 'web', 'Dockerfile');
    if (fs.existsSync(webDockerfilePath)) {
      const content = fs.readFileSync(webDockerfilePath, 'utf-8');
      assert.ok(content.includes('Shylesh Kumar'), 'apps/web/Dockerfile must be owned and authored by Shylesh Kumar');
    }
  });
});

describe('Suite 5: Zero Secrets Scan Across Container Infrastructure', () => {
  const containerFiles = [
    'docker-compose.yml',
    'services/api/Dockerfile',
    'services/worker/Dockerfile',
    'services/worker/package.json',
    'services/worker/tsconfig.json',
    'services/worker/src/contracts.ts',
    'services/worker/src/worker.service.ts',
    'services/worker/src/main.ts',
  ];

  it('no sensitive secret keys, private credentials, or live passwords in container files', () => {
    const forbiddenPatterns = [
      /ghp_[a-zA-Z0-9]{36}/,
      /github_pat_[a-zA-Z0-9_]{82}/,
      /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      /AKIA[0-9A-Z]{16}/,
      /eyJhbGciOi/,
    ];

    for (const relPath of containerFiles) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist for secret scan: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf-8');
      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Forbidden secret pattern ${pattern} detected in ${relPath}`);
      }
    }
  });
});

