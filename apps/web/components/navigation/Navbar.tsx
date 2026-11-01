'use client';

/**
 * Global Navigation Header Component
 * Traceability: Spec §24.2, WCAG 2.1 AA Compliance
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ColdStartRadar } from '../system/ColdStartRadar';
import { RoleSwitcher } from '../auth/RoleSwitcher';
import { useAuth } from '../../contexts/AuthContext';
import { ScenarioTriggerModal } from '../scenarios/ScenarioTriggerModal';
import { DemoResetModal } from '../scenarios/DemoResetModal';

export function Navbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const isNavActive = (href: string) => {
    if (href === '/' && pathname === '/') return true;
    if (href !== '/' && pathname?.startsWith(href)) return true;
    return false;
  };

  return (
    <header
      role="banner"
      className="border-b border-[var(--border-subtle)] bg-[var(--surface-surface)]/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand & Profile Indicator */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 group focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] rounded"
          >
            <span
              className="w-2.5 h-2.5 rounded-full bg-[var(--status-investigating)] shadow-[0_0_8px_var(--status-investigating)]"
              aria-hidden="true"
            />
            <span className="font-mono font-bold tracking-wider text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
              SENTINEL<span className="text-[var(--accent-primary)]">OPS</span>
            </span>
          </Link>

          <span
            className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium border border-[var(--status-mitigated)]/40 text-[var(--status-mitigated)] bg-[var(--status-mitigated)]/10"
            title="Current runtime profile: Profile H (Hosted Public Demo with synthetic fixtures)"
          >
            PROFILE H • HOSTED FIXTURE
          </span>
        </div>

        {/* Navigation Links */}
        <nav role="navigation" aria-label="Main Navigation" className="flex items-center gap-1 sm:gap-4 text-sm font-medium">
          <Link
            href="/"
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isNavActive('/')
                ? 'text-[var(--text-primary)] bg-[var(--surface-raised)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
            }`}
          >
            Overview
          </Link>
          <Link
            href="/services"
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isNavActive('/services')
                ? 'text-[var(--text-primary)] bg-[var(--surface-raised)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
            }`}
          >
            Services
          </Link>
          <Link
            href="/incidents"
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isNavActive('/incidents')
                ? 'text-[var(--text-primary)] bg-[var(--surface-raised)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
            }`}
          >
            Incidents
          </Link>
          <Link
            href="/scenarios"
            className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${
              isNavActive('/scenarios')
                ? 'text-amber-300 bg-[var(--surface-raised)] font-semibold border border-amber-500/30'
                : 'text-amber-400/80 hover:text-amber-300 hover:bg-[var(--surface-raised)]'
            }`}
            title="Interactive Resilience & Chaos Testing Lab"
          >
            <span className="text-amber-400 text-xs">⚡</span>
            <span>Chaos Lab</span>
          </Link>
          <Link
            href="/jobs"
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isNavActive('/jobs')
                ? 'text-[var(--text-primary)] bg-[var(--surface-raised)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
            }`}
          >
            Queue
          </Link>
          <Link
            href="/runbooks"
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isNavActive('/runbooks')
                ? 'text-[var(--text-primary)] bg-[var(--surface-raised)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
            }`}
          >
            Runbooks
          </Link>
          <Link
            href="/reports"
            className={`px-3 py-1.5 rounded-md transition-colors ${
              isNavActive('/reports')
                ? 'text-[var(--text-primary)] bg-[var(--surface-raised)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)]'
            }`}
          >
            Reports
          </Link>
        </nav>

        {/* Right-Side Controls: Radar, Scenario Button, Role Switcher & Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ColdStartRadar />

          {/* Demo Scenario Picker Trigger Button */}
          <button
            onClick={() => setIsScenarioModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-amber-500/40 bg-amber-950/20 text-amber-200 hover:bg-amber-950/40 hover:border-amber-500/60 transition-colors"
            title="Trigger synthetic demo incidents and telemetry failure modes"
          >
            <span className="text-amber-400">⚡</span>
            <span>Scenarios</span>
          </button>

          {/* Admin Demo Reset Button */}
          {user.role === 'admin' && (
            <button
              onClick={() => setIsResetModalOpen(true)}
              className="hidden lg:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded-md border border-red-500/30 text-red-300 bg-red-950/20 hover:bg-red-950/40 transition-colors"
              title="Purge ephemeral demo rows (Admin only)"
            >
              <span>↺ Reset</span>
            </button>
          )}

          {/* Interactive Demo Role Switcher */}
          <RoleSwitcher />

          {/* User Profile / Login Link */}
          <Link
            href="/login"
            className="flex items-center gap-2 px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:bg-[var(--surface-surface)] hover:text-[var(--text-primary)] text-[var(--text-secondary)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            title={`Signed in as ${user.displayName} (${user.email}). Click to view login options.`}
          >
            <span className="w-5 h-5 rounded-full bg-[var(--surface-sunken)] border border-[var(--border-subtle)] flex items-center justify-center text-[10px] font-mono font-bold text-[var(--accent-primary)]">
              {user.displayName.charAt(0).toUpperCase()}
            </span>
            <span className="hidden xl:inline-block max-w-[120px] truncate">
              {user.displayName}
            </span>
          </Link>
        </div>
      </div>

      {/* Scenario Trigger & Reset Modals */}
      <ScenarioTriggerModal
        isOpen={isScenarioModalOpen}
        onClose={() => setIsScenarioModalOpen(false)}
      />
      <DemoResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
      />
    </header>
  );
}
