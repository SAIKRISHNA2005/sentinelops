/**
 * SentinelOps Shared Testing Harness & Mock Factory
 * Traceability: Spec §25, Appendix Q
 */

import fs from 'node:fs';
import path from 'node:path';

export interface MockRequestOptions {
  method?: string;
  url?: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  status: (code: number) => MockResponse;
  json: (data: unknown) => MockResponse;
  send: (data: unknown) => MockResponse;
}

/**
 * Creates a mock HTTP request object for controller / middleware unit testing.
 */
export function createMockRequest(options: MockRequestOptions = {}) {
  return {
    method: options.method || 'GET',
    url: options.url || '/',
    headers: options.headers || {},
    body: options.body || {},
  };
}

/**
 * Creates a mock HTTP response object capturing status codes and response bodies.
 */
export function createMockResponse(): MockResponse {
  const res: MockResponse = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(data: unknown) {
      this.body = data;
      this.headers['content-type'] = 'application/json';
      return this;
    },
    send(data: unknown) {
      this.body = data;
      return this;
    },
  };
  return res;
}

/**
 * Loads and parses a JSON fixture file safely.
 */
export function loadJsonFixture<T = unknown>(fixturePath: string): T {
  const fullPath = path.isAbsolute(fixturePath)
    ? fixturePath
    : path.resolve(process.cwd(), fixturePath);

  if (!fs.existsSync(fullPath)) {
    throw new Error(`[Test Harness] Fixture file not found: ${fullPath}`);
  }
  const content = fs.readFileSync(fullPath, 'utf-8');
  return JSON.parse(content) as T;
}

