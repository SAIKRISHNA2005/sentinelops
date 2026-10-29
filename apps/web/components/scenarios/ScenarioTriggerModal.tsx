'use client';

/**
 * Synthetic Demo Scenario Picker & Generator Modal
 * Traceability: Spec §6, §14.2, Appendix N.1, P.4
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiClient } from '../../lib/api-client';
import {
  CANONICAL_DEMO_SCENARIOS,
  type ScenarioDefinition,
  type ScenarioExecutionResult,
} from '../../lib/contracts';
import { SeverityBadge } from '../ui/Badge';

interface ScenarioTriggerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScenarioTriggered?: (result: ScenarioExecutionResult) => void;
}

export function ScenarioTriggerModal({ isOpen, onClose, onScenarioTriggered }: ScenarioTriggerModalProps) {
  const { user } = useAuth();
  const [selectedScenario, setSelectedScenario] = useState<ScenarioDefinition | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResult, setExecutionResult] = useState<ScenarioExecutionResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const isViewer = user?.role === 'viewer';
  const apiClient = new ApiClient({}, user?.role);

  const handleTrigger = async (scenario: ScenarioDefinition) => {
    if (isViewer) return;

    setSelectedScenario(scenario);
    setIsExecuting(true);
    setErrorMsg(null);
    setExecutionResult(null);

    try {
      const result = await apiClient.triggerScenario(scenario.id, 42, user?.role);
      setExecutionResult(result);
      if (onScenarioTriggered) {
        onScenarioTriggered(result);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to trigger scenario');
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scenario-modal-title"
    >
      <div className="relative w-full max-w-3xl rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4 bg-[var(--surface-raised)]/50">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[var(--accent-primary)]"></span>
            </span>
            <div>
              <h2 id="scenario-modal-title" className="text-lg font-semibold text-[var(--text-primary)]">
                Synthetic Demo Incident Generator
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Inject deterministic failure modes and observable telemetry into target services
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Truthful Fixture Disclaimer Banner */}
          <div className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-sunken)] flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                [SYNTHETIC SCENARIO]
              </span>
              <span className="text-xs text-[var(--text-secondary)]">
                Controlled simulation environment. Automated remediation actions are locked to <strong>simulate</strong> mode.
              </span>
            </div>
            {isViewer && (
              <span className="text-xs font-medium text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-700/50 whitespace-nowrap">
                Viewer: Read-Only
              </span>
            )}
          </div>

          {/* Feedback Messages */}
          {executionResult && (
            <div className="p-4 rounded-lg border border-emerald-500/40 bg-emerald-950/40 text-emerald-200 space-y-1">
              <div className="flex items-center justify-between font-semibold text-sm">
                <span>✓ Scenario Injected Successfully</span>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-900/60 border border-emerald-600/40">
                  {executionResult.incidentNumber}
                </span>
              </div>
              <p className="text-xs text-emerald-300">{executionResult.message}</p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-950/40 text-red-200 text-xs">
              <strong>Error:</strong> {errorMsg}
            </div>
          )}

          {/* Canonical Scenario Cards */}
          <div className="space-y-3">
            {CANONICAL_DEMO_SCENARIOS.map((scenario) => {
              const isSelected = selectedScenario?.id === scenario.id;
              return (
                <div
                  key={scenario.id}
                  className={`p-4 rounded-lg border transition-all ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--surface-raised)] shadow-md'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-sunken)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-sm text-[var(--text-primary)]">
                          {scenario.title}
                        </h3>
                        <SeverityBadge severity={scenario.severity} />
                        <span className="text-xs font-mono text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--surface-raised)] border border-[var(--border-subtle)]">
                          {scenario.targetService}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {scenario.description}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {scenario.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-raised)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        ~{scenario.estimatedDurationSeconds}s TTL
                      </span>
                      <button
                        onClick={() => handleTrigger(scenario)}
                        disabled={isViewer || isExecuting}
                        title={
                          isViewer
                            ? 'Viewer role is read-only. Switch to Responder or Admin role in top navigation.'
                            : `Trigger synthetic scenario: ${scenario.title}`
                        }
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
                          isViewer
                            ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed opacity-60'
                            : isExecuting && isSelected
                            ? 'bg-[var(--accent-primary)]/50 text-white cursor-wait'
                            : 'bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] shadow-sm'
                        }`}
                      >
                        {isExecuting && isSelected ? 'Injecting Signals...' : isViewer ? 'Read-Only' : 'Trigger Scenario'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3 bg-[var(--surface-raised)]/50 text-xs text-[var(--text-muted)]">
          <span>Active Role: <strong className="text-[var(--text-primary)] uppercase font-mono">{user?.role || 'viewer'}</strong></span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

