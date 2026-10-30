/**
 * SentinelOps Live Evidence Source Implementation (Prometheus & Loki)
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Appendix N.1, E.3, E.4
 */

import type { EvidenceSource } from './evidence-source.interface.ts';
import { GitHubSourceLookupService } from './github-source-lookup.service.ts';
import type {
  BoundedMetricQuery,
  MetricSeries,
  BoundedLogQuery,
  LogEntry,
  BoundedDeploymentQuery,
  DeploymentEvidence,
  BoundedSourceQuery,
  SourceSnippet,
  SourceUnavailable,
} from '../../../../packages/contracts/src/evidence.ts';
import { buildBoundedPromQl } from '../../../../packages/core/src/evidence/promql-templates.ts';
import { buildBoundedLogQl } from '../../../../packages/core/src/evidence/logql-templates.ts';
import { generateErrorSignature } from '../../../../packages/core/src/evidence/signature.ts';

export class LiveEvidenceSource implements EvidenceSource {
  private prometheusBaseUrl: string;
  private lokiBaseUrl: string;
  private sourceLookup: GitHubSourceLookupService;

  constructor(
    prometheusBaseUrl: string = process.env.PROMETHEUS_BASE_URL || process.env.PROMETHEUS_URL || 'http://localhost:9090',
    lokiBaseUrl: string = process.env.LOKI_BASE_URL || process.env.LOKI_URL || 'http://localhost:3100',
    sourceLookup: GitHubSourceLookupService = new GitHubSourceLookupService()
  ) {
    this.prometheusBaseUrl = prometheusBaseUrl;
    this.lokiBaseUrl = lokiBaseUrl;
    this.sourceLookup = sourceLookup;
  }

  public async getMetrics(q: BoundedMetricQuery): Promise<MetricSeries | SourceUnavailable> {
    const timestamp = new Date().toISOString();

    try {
      const promql = buildBoundedPromQl(q);
      const url = new URL(`${this.prometheusBaseUrl}/api/v1/query_range`);
      url.searchParams.set('query', promql);
      url.searchParams.set('start', new Date(q.startTime).toISOString());
      url.searchParams.set('end', new Date(q.endTime).toISOString());
      url.searchParams.set('step', String(q.stepSeconds || 60));

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) {
        return {
          status: 'unavailable',
          reason: 'provider_unavailable',
          source: 'prometheus',
          message: `Prometheus query returned HTTP ${res.status}: ${res.statusText}`,
          timestamp,
          limitations: 'Metric telemetry degraded or scraping agent offline.',
        };
      }

      const body = (await res.json()) as {
        status: string;
        data?: { result: Array<{ values: [number, string][] }> };
      };

      if (body.status !== 'success' || !body.data?.result?.[0]?.values) {
        return {
          status: 'unavailable',
          reason: 'provider_unavailable',
          source: 'prometheus',
          message: 'No active metric series found matching query window.',
          timestamp,
          limitations: 'Ensure service metrics are properly configured and scraped.',
        };
      }

      const points = body.data.result[0].values.map(([sec, valStr]) => ({
        timestamp: new Date(sec * 1000).toISOString(),
        value: parseFloat(parseFloat(valStr).toFixed(2)),
      }));

      return {
        service: q.service,
        environment: q.environment,
        metricType: q.metricType,
        window: q.window,
        points,
        unit: q.metricType.includes('rate') ? '%' : q.metricType.includes('latency') ? 'ms' : 'count',
        source: 'prometheus',
      };
    } catch (err: unknown) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return {
        status: 'unavailable',
        reason: isTimeout ? 'provider_timeout' : 'provider_unavailable',
        source: 'prometheus',
        message: isTimeout ? 'Prometheus query timed out after 4000ms.' : 'Prometheus instance unreachable.',
        timestamp,
        limitations: 'Local Profile L Prometheus container must be running, or switch to fixture mode.',
      };
    }
  }

  public async getLogs(q: BoundedLogQuery): Promise<LogEntry[] | SourceUnavailable> {
    const timestamp = new Date().toISOString();

    try {
      const { logQl, limit } = buildBoundedLogQl(q);
      const url = new URL(`${this.lokiBaseUrl}/loki/api/v1/query_range`);
      url.searchParams.set('query', logQl);
      url.searchParams.set('start', String(new Date(q.startTime).getTime() * 1000000)); // nanoseconds
      url.searchParams.set('end', String(new Date(q.endTime).getTime() * 1000000));
      url.searchParams.set('limit', String(limit));

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timer);

      if (!res.ok) {
        return {
          status: 'unavailable',
          reason: 'provider_unavailable',
          source: 'loki',
          message: `Loki query returned HTTP ${res.status}: ${res.statusText}`,
          timestamp,
          limitations: 'Loki aggregation service unavailable.',
        };
      }

      const body = (await res.json()) as {
        status: string;
        data?: { result: Array<{ values: [string, string][] }> };
      };

      if (body.status !== 'success' || !body.data?.result) {
        return [];
      }

      const entries: LogEntry[] = [];
      for (const stream of body.data.result) {
        for (const [nanoStr, line] of stream.values) {
          const logTs = new Date(parseInt(nanoStr.slice(0, 13), 10)).toISOString();
          let parsed: Record<string, unknown> = {};
          try {
            parsed = JSON.parse(line);
          } catch {
            parsed = { message: line };
          }

          const msg = (parsed.message as string) || line;
          const errType = (parsed.errorType as string) || (msg.includes(':') ? msg.split(':')[0] : 'Error');

          entries.push({
            id: `loki-${nanoStr.slice(-8)}`,
            timestamp: logTs,
            service: q.service,
            environment: q.environment,
            level: (parsed.level as any) || q.level || 'error',
            message: msg,
            errorType: errType,
            stackTrace: parsed.stackTrace as string | undefined,
            traceId: parsed.traceId as string | undefined,
            requestId: parsed.requestId as string | undefined,
            signature: generateErrorSignature(errType, msg),
          });
        }
      }

      return entries;
    } catch (err: unknown) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      return {
        status: 'unavailable',
        reason: isTimeout ? 'provider_timeout' : 'provider_unavailable',
        source: 'loki',
        message: isTimeout ? 'Loki query timed out after 4000ms.' : 'Loki aggregation container unreachable.',
        timestamp,
        limitations: 'Local Loki container required for live log streaming in Profile L.',
      };
    }
  }

  public async getDeployments(_q: BoundedDeploymentQuery): Promise<DeploymentEvidence[] | SourceUnavailable> {
    // In live mode, deployments are retrieved from persistent deployment events in PostgreSQL
    return [];
  }

  public async getSourceSnippet(q: BoundedSourceQuery): Promise<SourceSnippet | SourceUnavailable> {
    return this.sourceLookup.getSourceSnippet(q);
  }
}
