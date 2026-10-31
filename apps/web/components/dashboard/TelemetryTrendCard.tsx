'use client';

/**
 * SentinelOps Telemetry Trend Visualizer & Metric Charts
 * Traceability: Spec Feature 10, §6, §14.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useMemo } from 'react';

export type TimeWindow = '1h' | '6h' | '24h' | '7d';

interface MetricDataPoint {
  timestamp: string;
  label: string;
  errorRate: number; // percentage
  latencyP99: number; // ms
}

interface TelemetryTrendCardProps {
  serviceName?: string;
  initialWindow?: TimeWindow;
  forceUnavailable?: boolean;
}

// Deterministic telemetry trend data sets per window (Appendix K reference points)
const WINDOW_SERIES_MAP: Record<TimeWindow, MetricDataPoint[]> = {
  '1h': [
    { timestamp: '12:00', label: '12:00', errorRate: 0.1, latencyP99: 82 },
    { timestamp: '12:10', label: '12:10', errorRate: 14.2, latencyP99: 1420 },
    { timestamp: '12:20', label: '12:20', errorRate: 11.8, latencyP99: 1180 },
    { timestamp: '12:30', label: '12:30', errorRate: 0.8, latencyP99: 98 },
    { timestamp: '12:40', label: '12:40', errorRate: 0.2, latencyP99: 88 },
    { timestamp: '12:50', label: '12:50', errorRate: 0.1, latencyP99: 84 },
  ],
  '6h': [
    { timestamp: '07:00', label: '07:00', errorRate: 0.05, latencyP99: 78 },
    { timestamp: '09:00', label: '09:00', errorRate: 0.1, latencyP99: 80 },
    { timestamp: '11:00', label: '11:00', errorRate: 0.08, latencyP99: 85 },
    { timestamp: '12:15', label: '12:15', errorRate: 14.2, latencyP99: 1420 },
    { timestamp: '12:45', label: '12:45', errorRate: 0.8, latencyP99: 98 },
    { timestamp: '13:00', label: '13:00', errorRate: 0.12, latencyP99: 82 },
  ],
  '24h': [
    { timestamp: '14:00', label: 'Yesterday', errorRate: 0.09, latencyP99: 80 },
    { timestamp: '20:00', label: '20:00', errorRate: 0.11, latencyP99: 84 },
    { timestamp: '02:00', label: '02:00', errorRate: 0.04, latencyP99: 75 },
    { timestamp: '08:00', label: '08:00', errorRate: 0.08, latencyP99: 82 },
    { timestamp: '12:15', label: 'Peak Inc.', errorRate: 14.2, latencyP99: 1420 },
    { timestamp: '14:00', label: 'Now', errorRate: 0.1, latencyP99: 81 },
  ],
  '7d': [
    { timestamp: 'Day -6', label: 'D-6', errorRate: 0.08, latencyP99: 85 },
    { timestamp: 'Day -4', label: 'D-4', errorRate: 0.07, latencyP99: 82 },
    { timestamp: 'Day -2', label: 'D-2', errorRate: 0.1, latencyP99: 89 },
    { timestamp: 'Yesterday', label: 'Yest', errorRate: 0.09, latencyP99: 81 },
    { timestamp: 'Today', label: 'Today', errorRate: 14.2, latencyP99: 1420 },
    { timestamp: 'Current', label: 'Now', errorRate: 0.1, latencyP99: 83 },
  ],
};

export function TelemetryTrendCard({
  serviceName = 'checkout-api',
  initialWindow = '1h',
  forceUnavailable = false,
}: TelemetryTrendCardProps) {
  const [selectedWindow, setSelectedWindow] = useState<TimeWindow>(initialWindow);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [isUnavailable, setIsUnavailable] = useState<boolean>(forceUnavailable);

  const points = useMemo(() => WINDOW_SERIES_MAP[selectedWindow], [selectedWindow]);

  // Derived max values for SVG scaling
  const maxErrorRate = useMemo(() => Math.max(...points.map((p) => p.errorRate), 15), [points]);
  const maxLatency = useMemo(() => Math.max(...points.map((p) => p.latencyP99), 1600), [points]);

  // Chart dimensions
  const svgWidth = 500;
  const svgHeight = 110;
  const padX = 25;
  const padY = 15;

  const getCoordinates = (val: number, max: number, idx: number, total: number) => {
    const x = padX + (idx / (total - 1)) * (svgWidth - padX * 2);
    const y = svgHeight - padY - (val / max) * (svgHeight - padY * 2);
    return { x, y };
  };

  // Build SVG path strings
  const errorPath = useMemo(() => {
    if (points.length < 2) return '';
    return points
      .map((p, idx) => {
        const { x, y } = getCoordinates(p.errorRate, maxErrorRate, idx, points.length);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [points, maxErrorRate]);

  const latencyPath = useMemo(() => {
    if (points.length < 2) return '';
    return points
      .map((p, idx) => {
        const { x, y } = getCoordinates(p.latencyP99, maxLatency, idx, points.length);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [points, maxLatency]);

  const windows: TimeWindow[] = ['1h', '6h', '24h', '7d'];

  return (
    <div
      data-testid="telemetry-trend-card"
      className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 space-y-4"
    >
      {/* Header & Window Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Telemetry Metric Trends
            </h3>
            <span className="rounded bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-400 border border-emerald-500/20">
              {serviceName}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Real-time correlation of HTTP 5xx error rate and P99 latency against recovery thresholds.
          </p>
        </div>

        {/* Time Window Buttons */}
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/80 p-1">
          {windows.map((win) => (
            <button
              key={win}
              type="button"
              data-testid={`window-btn-${win}`}
              onClick={() => setSelectedWindow(win)}
              className={`rounded px-2.5 py-1 text-xs font-mono font-medium transition-colors ${
                selectedWindow === win
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              {win}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Telemetry Metrics Unavailable State */}
      {isUnavailable ? (
        <div
          data-testid="telemetry-unavailable-state"
          className="rounded-lg border border-amber-800/40 bg-amber-950/20 p-6 text-center space-y-2"
        >
          <div className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-900/40 text-amber-300 font-mono text-sm font-bold">
            !
          </div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Telemetry Metrics Unavailable
          </h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Live Prometheus/OTel scraper is currently unreachable or disconnected in this environment profile.
            SentinelOps never presents artificial zero values for unmonitored metrics.
          </p>
          <button
            type="button"
            onClick={() => setIsUnavailable(false)}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 hover:underline"
          >
            Show Cached Profile H Telemetry &rarr;
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Chart 1: Error Rate */}
          <div className="rounded border border-slate-800/80 bg-slate-950/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-rose-400 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                Error Rate (5xx %)
              </span>
              <span className="font-mono text-slate-400">
                Peak: <strong className="text-rose-300">14.2%</strong> &rarr; Current: <strong className="text-emerald-400">0.1%</strong>
              </span>
            </div>

            <div className="relative overflow-hidden">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-24 text-rose-500"
                role="img"
                aria-label={`Error rate trend over ${selectedWindow}`}
              >
                {/* Horizontal recovery ceiling threshold line (5%) */}
                <line
                  x1={padX}
                  y1={svgHeight - padY - (5 / maxErrorRate) * (svgHeight - padY * 2)}
                  x2={svgWidth - padX}
                  y2={svgHeight - padY - (5 / maxErrorRate) * (svgHeight - padY * 2)}
                  stroke="#e11d48"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  strokeOpacity="0.4"
                />
                {/* Metric Area / Line */}
                <path
                  d={errorPath}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Data Points */}
                {points.map((p, idx) => {
                  const { x, y } = getCoordinates(p.errorRate, maxErrorRate, idx, points.length);
                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r={hoverIndex === idx ? 4.5 : 3}
                      className={p.errorRate > 5 ? 'fill-rose-500' : 'fill-emerald-400'}
                    />
                  );
                })}
              </svg>
            </div>

            <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-1">
              <span>{points[0]?.label}</span>
              <span className="text-rose-400/80">Threshold Ceiling: 5.0%</span>
              <span>{points[points.length - 1]?.label}</span>
            </div>
          </div>

          {/* Chart 2: P99 Latency */}
          <div className="rounded border border-slate-800/80 bg-slate-950/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-cyan-400 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                P99 Latency (ms)
              </span>
              <span className="font-mono text-slate-400">
                Peak: <strong className="text-cyan-300">1420ms</strong> &rarr; Current: <strong className="text-emerald-400">84ms</strong>
              </span>
            </div>

            <div className="relative overflow-hidden">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-24 text-cyan-500"
                role="img"
                aria-label={`P99 Latency trend over ${selectedWindow}`}
              >
                {/* Horizontal recovery ceiling threshold line (300ms) */}
                <line
                  x1={padX}
                  y1={svgHeight - padY - (300 / maxLatency) * (svgHeight - padY * 2)}
                  x2={svgWidth - padX}
                  y2={svgHeight - padY - (300 / maxLatency) * (svgHeight - padY * 2)}
                  stroke="#06b6d4"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  strokeOpacity="0.4"
                />
                {/* Metric Area / Line */}
                <path
                  d={latencyPath}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Data Points */}
                {points.map((p, idx) => {
                  const { x, y } = getCoordinates(p.latencyP99, maxLatency, idx, points.length);
                  return (
                    <circle
                      key={idx}
                      cx={x}
                      cy={y}
                      r={hoverIndex === idx ? 4.5 : 3}
                      className={p.latencyP99 > 300 ? 'fill-cyan-400' : 'fill-emerald-400'}
                    />
                  );
                })}
              </svg>
            </div>

            <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-1">
              <span>{points[0]?.label}</span>
              <span className="text-cyan-400/80">SLA Ceiling: 300ms</span>
              <span>{points[points.length - 1]?.label}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

