'use client';

/**
 * Admin Demo Environment Reset Modal
 * Purges ephemeral synthetic demo rows and restores baseline fixtures.
 * Traceability: Spec §14.2, Task 5
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiClient } from '../../lib/api-client';

interface DemoResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetComplete?: () => void;
}

export function DemoResetModal({ isOpen, onClose, onResetComplete }: DemoResetModalProps) {
  const { user } = useAuth();
  const [confirmationInput, setConfirmationInput] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const isAdmin = user?.role === 'admin';
  const isConfirmed = confirmationInput.trim().toUpperCase() === 'RESET DEMO';
  const apiClient = new ApiClient({}, user?.role);

  const handleReset = async () => {
    if (!isAdmin || !isConfirmed) return;

    setIsResetting(true);
    setErrorMessage(null);
    setResultMessage(null);

    try {
      const res = await apiClient.resetDemoEnvironment(user?.role);
      setResultMessage(`${res.message} (${res.rowsPurged} ephemeral rows purged).`);
      setConfirmationInput('');
      if (onResetComplete) {
        onResetComplete();
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to reset demo environment');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="relative w-full max-w-md rounded-xl border border-red-500/30 bg-[var(--surface-surface)] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4 bg-red-950/20">
          <div className="flex items-center gap-2 text-red-400">
            <span className="text-lg">⚠</span>
            <h2 id="reset-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
              Reset Demo Environment
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-red-950 text-red-300 border border-red-800">
              [SYNTHETIC ENVIRONMENT]
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            This action purges all ephemeral <code>demo_scenario_runs</code> and synthetic telemetry records, restoring the operations console to baseline fixtures.
          </p>

          {!isAdmin ? (
            <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-950/20 text-amber-200 text-xs">
              <strong>Admin Role Required:</strong> You are currently signed in as{' '}
              <span className="font-mono uppercase font-bold text-amber-300">{user?.role || 'viewer'}</span>. Switch to Admin role in the top navigation to authorize demo purges.
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Type <strong className="text-red-400 font-mono">RESET DEMO</strong> to confirm:
              </label>
              <input
                type="text"
                value={confirmationInput}
                onChange={(e) => setConfirmationInput(e.target.value)}
                placeholder="RESET DEMO"
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border-subtle)] bg-[var(--surface-sunken)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
              />
            </div>
          )}

          {resultMessage && (
            <div className="p-3.5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 text-emerald-200 text-xs">
              ✓ {resultMessage}
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-950/40 text-red-200 text-xs">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3 bg-[var(--surface-raised)]/50">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-raised)]"
          >
            Cancel
          </button>
          <button
            onClick={handleReset}
            disabled={!isAdmin || !isConfirmed || isResetting}
            className={`px-4 py-1.5 rounded text-xs font-semibold transition-all ${
              !isAdmin || !isConfirmed
                ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700'
                : isResetting
                ? 'bg-red-800 text-white cursor-wait'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-sm'
            }`}
          >
            {isResetting ? 'Purging Rows...' : 'Confirm Reset'}
          </button>
        </div>
      </div>
    </div>
  );
}
