/**
 * SentinelOps Client-Side Performance Profiler & Request Deduplicator
 * Traceability: Spec Section 12, §14.3, ADR-003, ADR-005
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

export interface LatencySample {
  id: string;
  path: string;
  method: string;
  durationMs: number;
  statusCode: number;
  isCached: boolean;
  timestamp: string;
}

export interface ProfilerSummary {
  sampleCount: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  deduplicatedCount: number;
  cacheHitRatio: number;
}

export class PerformanceProfiler {
  private samples: LatencySample[] = [];
  private readonly maxSamples: number;
  private inFlightRequests = new Map<string, Promise<unknown>>();
  private deduplicatedCount = 0;
  private memoryCache = new Map<string, { data: unknown; expiresAtMs: number }>();

  constructor(maxSamples = 50) {
    this.maxSamples = maxSamples;
  }

  /**
   * Record a request timing sample
   */
  public recordSample(
    path: string,
    method: string,
    durationMs: number,
    statusCode: number,
    isCached = false
  ): LatencySample {
    const sample: LatencySample = {
      id: `perf-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      path,
      method,
      durationMs: Number(durationMs.toFixed(2)),
      statusCode,
      isCached,
      timestamp: new Date().toISOString(),
    };

    this.samples.push(sample);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    return sample;
  }

  /**
   * In-Flight Request Coalescing
   * Ensures identical concurrent GET requests share a single network call.
   */
  public async deduplicate<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    if (this.inFlightRequests.has(key)) {
      this.deduplicatedCount++;
      return this.inFlightRequests.get(key) as Promise<T>;
    }

    const promise = (async () => {
      try {
        return await fetcher();
      } finally {
        this.inFlightRequests.delete(key);
      }
    })();

    this.inFlightRequests.set(key, promise);
    return promise;
  }

  /**
   * Short-lived client-side cache for high-frequency queries
   */
  public async cachedWrap<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
  ): Promise<{ data: T; isCached: boolean }> {
    const now = Date.now();
    const existing = this.memoryCache.get(key);

    if (existing && existing.expiresAtMs > now) {
      return { data: existing.data as T, isCached: true };
    }

    const data = await this.deduplicate(key, fetcher);
    this.memoryCache.set(key, {
      data,
      expiresAtMs: now + ttlSeconds * 1000,
    });

    return { data, isCached: false };
  }

  public getSummary(): ProfilerSummary {
    if (this.samples.length === 0) {
      return {
        sampleCount: 0,
        averageLatencyMs: 0,
        p95LatencyMs: 0,
        minLatencyMs: 0,
        maxLatencyMs: 0,
        deduplicatedCount: this.deduplicatedCount,
        cacheHitRatio: 0,
      };
    }

    const durations = this.samples.map((s) => s.durationMs).sort((a, b) => a - b);
    const sum = durations.reduce((acc, d) => acc + d, 0);
    const averageLatencyMs = Number((sum / durations.length).toFixed(2));
    const minLatencyMs = durations[0] || 0;
    const maxLatencyMs = durations[durations.length - 1] || 0;

    const p95Index = Math.min(
      durations.length - 1,
      Math.floor(durations.length * 0.95)
    );
    const p95LatencyMs = durations[p95Index] || 0;

    const cachedCount = this.samples.filter((s) => s.isCached).length;
    const cacheHitRatio = Number(((cachedCount / this.samples.length) * 100).toFixed(1));

    return {
      sampleCount: this.samples.length,
      averageLatencyMs,
      p95LatencyMs,
      minLatencyMs,
      maxLatencyMs,
      deduplicatedCount: this.deduplicatedCount,
      cacheHitRatio,
    };
  }

  public getRecentSamples(): LatencySample[] {
    return [...this.samples].reverse();
  }

  public clear(): void {
    this.samples = [];
    this.inFlightRequests.clear();
    this.memoryCache.clear();
    this.deduplicatedCount = 0;
  }
}

export const globalProfiler = new PerformanceProfiler();

