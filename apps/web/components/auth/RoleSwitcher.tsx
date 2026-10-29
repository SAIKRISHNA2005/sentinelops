'use client';

/**
 * Interactive Role Switcher Component
 * Traceability: Spec §24.2, §24.3, Appendix A
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import type { UserRole } from '../../lib/contracts';

const ROLE_CONFIG: Record<
  'viewer' | 'responder' | 'admin',
  { label: string; badgeClass: string; description: string; permissionsSummary: string }
> = {
  viewer: {
    label: 'VIEWER',
    badgeClass: 'bg-sky-950/80 text-sky-300 border-sky-700/60',
    description: 'Public visitor with read-only access (Spec §24.2).',
    permissionsSummary: 'Read-only incidents, telemetry, and synthetic scenarios',
  },
  responder: {
    label: 'RESPONDER',
    badgeClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60',
    description: 'On-call SRE with incident triage & simulated remediation capabilities.',
    permissionsSummary: 'Triage, trigger investigations, approve simulated mitigations',
  },
  admin: {
    label: 'ADMIN',
    badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-700/60',
    description: 'Platform administrator with full system management.',
    permissionsSummary: 'Full administrative access across all resources & user roles',
  },
};

export function RoleSwitcher() {
  const { role, switchRole, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeConfig =
    ROLE_CONFIG[role as 'viewer' | 'responder' | 'admin'] || ROLE_CONFIG.viewer;

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectRole = (newRole: UserRole) => {
    switchRole(newRole);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block" ref={containerRef} role="group" aria-label="Demo Role Switcher">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`flex items-center gap-2 px-2.5 py-1 text-xs font-mono font-medium rounded border transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] ${activeConfig.badgeClass}`}
        title={`Active role: ${activeConfig.label}. Click to switch demo role.`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" aria-hidden="true" />
        <span className="tracking-wide">{activeConfig.label}</span>
        <svg
          className={`w-3 h-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Select Demo Role"
          className="absolute right-0 mt-2 w-72 rounded-lg bg-[var(--surface-raised)] border border-[var(--border-strong)] shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
        >
          <div className="px-2 py-1.5 border-b border-[var(--border-subtle)] mb-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Demo Role Switcher
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                Spec Appx A
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Switching roles updates client-side gating and Bearer tokens instantly.
            </p>
          </div>

          <div className="space-y-1">
            {(['viewer', 'responder', 'admin'] as const).map((r) => {
              const cfg = ROLE_CONFIG[r];
              const isSelected = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectRole(r)}
                  className={`w-full text-left px-2.5 py-2 rounded text-xs transition-colors flex flex-col gap-0.5 ${
                    isSelected
                      ? 'bg-[var(--surface-surface)] border border-[var(--accent-primary)]/50'
                      : 'hover:bg-[var(--surface-surface)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {cfg.label}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] font-mono text-[var(--accent-primary)] font-medium">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] leading-tight">
                    {cfg.permissionsSummary}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-muted)] flex items-center justify-between">
            <span>Signed in as:</span>
            <span className="font-mono truncate max-w-[140px] text-[var(--text-secondary)]">
              {user.email}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

