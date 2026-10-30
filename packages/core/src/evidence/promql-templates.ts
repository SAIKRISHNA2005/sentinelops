/**
 * SentinelOps Allowlisted Bounded PromQL Query Templates
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Appendix E.3
 */

import type { MetricType, MetricWindow, BoundedMetricQuery } from '../../../contracts/src/evidence.ts';

export const ALLOWLISTED_METRIC_TYPES: MetricType[] = [
  'error_rate',
  'latency_p95',
  'request_rate',
  'dependency_failure_rate',
  'dependency_latency_p95',
  'queue_depth',
];

export const VALID_METRIC_WINDOWS: MetricWindow[] = ['1m', '5m', '15m', '1h'];
const VALID_WINDOWS: ReadonlySet<MetricWindow> = new Set(VALID_METRIC_WINDOWS);
const VALID_ENVIRONMENTS = new Set(['production', 'staging', 'development']);
const SERVICE_NAME_REGEX = /^[a-z0-9-_]{2,64}$/i;

const PROMQL_TEMPLATES: Record<MetricType, (s: string, e: string, w: string) => string> = {
  error_rate: (s, e, w) =>
    `100 * sum(rate(http_requests_total{service="${s}",env="${e}",status_class="5xx"}[${w}])) / sum(rate(http_requests_total{service="${s}",env="${e}"}[${w}]))`,
  latency_p95: (s, e, w) =>
    `histogram_quantile(0.95, sum by (le)(rate(http_request_duration_seconds_bucket{service="${s}",env="${e}"}[${w}])))`,
  request_rate: (s, e, w) =>
    `sum(rate(http_requests_total{service="${s}",env="${e}"}[${w}]))`,
  dependency_failure_rate: (s, e, w) =>
    `100 * sum(rate(dependency_calls_total{service="${s}",env="${e}",status="error"}[${w}])) / sum(rate(dependency_calls_total{service="${s}",env="${e}"}[${w}]))`,
  dependency_latency_p95: (s, e, w) =>
    `histogram_quantile(0.95, sum by (le)(rate(dependency_call_duration_seconds_bucket{service="${s}",env="${e}"}[${w}])))`,
  queue_depth: (s, e, _w) =>
    `sum(background_queue_depth{service="${s}",env="${e}"})`,
};

/**
 * Validates query parameters and constructs an allowlisted, parameterized PromQL query (Appendix E.3).
 * Throws on any arbitrary query text, unvalidated window, or illegal service characters.
 */
export function buildBoundedPromQl(query: BoundedMetricQuery): string {
  if (!query.service || !SERVICE_NAME_REGEX.test(query.service)) {
    throw new Error(`[PromQL Validation Error] Invalid service identifier: "${query.service}"`);
  }

  if (!VALID_ENVIRONMENTS.has(query.environment)) {
    throw new Error(`[PromQL Validation Error] Invalid environment: "${query.environment}"`);
  }

  if (!VALID_WINDOWS.has(query.window)) {
    throw new Error(`[PromQL Validation Error] Invalid metric window: "${query.window}". Allowed: 1m, 5m, 15m, 1h.`);
  }

  const templateFn = PROMQL_TEMPLATES[query.metricType];
  if (!templateFn) {
    throw new Error(`[PromQL Validation Error] "${query.metricType}" is not an allowlisted metric type`);
  }

  // Safe parameter injection - only allowlisted enums and regex-checked tokens
  const cleanService = query.service.trim().toLowerCase();
  const cleanEnv = query.environment.trim().toLowerCase();
  const cleanWindow = query.window;

  return templateFn(cleanService, cleanEnv, cleanWindow);
}

export const buildPromqlQuery = buildBoundedPromQl;
