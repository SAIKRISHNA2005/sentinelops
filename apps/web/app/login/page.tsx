'use client';

/**
 * SentinelOps Console Authentication Page
 * Traceability: Spec §24.2, §24.3, Appendix A (RBAC Matrix)
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';
import { FixturePill } from '../../components/ui/FixturePill';
import type { UserRole } from '../../lib/contracts';

export default function LoginPage() {
  const router = useRouter();
  const { user, role, switchRole, login, logout, availableProfiles } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCustomLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setNotification({ type: 'error', message: 'Please provide an email address' });
      return;
    }

    setIsSubmitting(true);
    setNotification(null);

    try {
      await login(email, password);
      setNotification({
        type: 'success',
        message: `Successfully authenticated as ${email}`,
      });
      setTimeout(() => {
        router.push('/incidents');
      }, 600);
    } catch (err: unknown) {
      setNotification({
        type: 'error',
        message: `Authentication failed: ${String(err)}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFastDemoLogin = (targetRole: UserRole) => {
    switchRole(targetRole);
    const targetProfile = availableProfiles.find((p) => p.role === targetRole);
    setNotification({
      type: 'success',
      message: `Switched demo session to ${targetProfile?.displayName || targetRole} (${targetRole.toUpperCase()})`,
    });
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      {/* Breadcrumb / Top Link */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/incidents"
          className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--accent-primary)] flex items-center gap-1.5 transition-colors focus:outline-none focus:underline"
        >
          <span aria-hidden="true">&larr;</span> Back to Incidents Console
        </Link>
        <FixturePill isFixture={true} label="SYNTHETIC AUTH CONSOLE" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Main Authentication Card */}
        <div className="md:col-span-7 bg-[var(--surface-surface)] border border-[var(--border-subtle)] rounded-xl p-6 shadow-xl relative overflow-hidden">
          {/* Subtle Top Accent Glow */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--status-investigating)] via-[var(--accent-primary)] to-[var(--status-mitigated)]" />

          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] shadow-[0_0_8px_var(--accent-primary)]" aria-hidden="true" />
              <h1 className="text-xl font-bold font-mono tracking-tight text-[var(--text-primary)]">
                Console Authentication
              </h1>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Authenticate against the SentinelOps platform. Role permissions strictly enforce Spec Appendix A boundaries.
            </p>
          </div>

          {/* Feedback notification */}
          {notification && (
            <div
              role="alert"
              aria-live="polite"
              className={`mb-4 px-3.5 py-2.5 rounded-lg text-xs font-mono border ${
                notification.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300'
                  : 'bg-red-950/70 border-red-700/60 text-red-300'
              }`}
            >
              {notification.message}
            </div>
          )}

          {/* Standard Login Form */}
          <form onSubmit={handleCustomLogin} role="form" aria-label="Sign In Form" className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-mono font-medium text-[var(--text-primary)] mb-1">
                Email Address <span className="text-[var(--status-critical)]" aria-hidden="true">*</span>
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. responder@sentinelops.test"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:border-transparent transition-all"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-mono font-medium text-[var(--text-primary)] mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg bg-[var(--surface-sunken)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:border-transparent transition-all"
              />
              <span className="text-[11px] text-[var(--text-muted)] mt-1 block">
                Synthetic profiles accept any test password in Profile H demo mode.
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider text-[var(--surface-base)] bg-[var(--accent-primary)] hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--accent-primary)] disabled:opacity-50"
            >
              {isSubmitting ? 'Authenticating...' : 'Sign In to Console'}
            </button>
          </form>

          {/* Notice */}
          <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] leading-relaxed">
            <span className="font-semibold text-[var(--text-secondary)]">Public Demo Notice:</span> In hosted Profile H mode, Supabase cloud authentication is mocked using pre-verified test personas.
          </div>
        </div>

        {/* Fast-Demo Personas & Current Session Sidebar */}
        <div className="md:col-span-5 space-y-6">
          {/* Current Active Session Card */}
          <div className="bg-[var(--surface-surface)] border border-[var(--border-subtle)] rounded-xl p-5 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Active Session
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase border ${
                  role === 'admin'
                    ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                    : role === 'responder'
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                    : 'bg-sky-950/80 text-sky-300 border-sky-700/60'
                }`}
              >
                {role}
              </span>
            </div>

            <div className="space-y-1.5 font-mono text-xs mb-4">
              <div className="text-[var(--text-primary)] font-medium truncate">
                {user.displayName}
              </div>
              <div className="text-[var(--text-muted)] text-[11px] truncate">
                {user.email}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] pt-1">
                ID: {user.id.substring(0, 18)}...
              </div>
            </div>

            <div className="flex gap-2">
              <Link
                href="/incidents"
                className="flex-1 py-1.5 px-3 rounded text-center text-xs font-mono font-medium bg-[var(--surface-raised)] hover:bg-[var(--surface-sunken)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors"
              >
                Go to Incidents
              </Link>
              <button
                type="button"
                onClick={logout}
                className="py-1.5 px-3 rounded text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent hover:border-[var(--border-subtle)] transition-colors"
                title="Reset session to default public Viewer"
              >
                Reset
              </button>
            </div>
          </div>

          {/* One-Click Fast Demo Login Presets */}
          <div className="bg-[var(--surface-surface)] border border-[var(--border-subtle)] rounded-xl p-5 shadow-lg">
            <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
              One-Click Demo Personas
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] mb-3">
              Select any role to test client gating and Spec Appendix A permissions:
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleFastDemoLogin('viewer')}
                className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between ${
                  role === 'viewer'
                    ? 'border-sky-600 bg-sky-950/40 text-sky-200'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                }`}
              >
                <div>
                  <div className="font-mono font-bold text-[var(--text-primary)]">Public Viewer</div>
                  <div className="text-[11px] text-[var(--text-muted)]">Read-only fixture inspection</div>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-950/80 text-sky-400 border border-sky-800">
                  Viewer
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleFastDemoLogin('responder')}
                className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between ${
                  role === 'responder'
                    ? 'border-emerald-600 bg-emerald-950/40 text-emerald-200'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                }`}
              >
                <div>
                  <div className="font-mono font-bold text-[var(--text-primary)]">Incident Responder</div>
                  <div className="text-[11px] text-[var(--text-muted)]">Triage, investigation, simulated fix</div>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                  Responder
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleFastDemoLogin('admin')}
                className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between ${
                  role === 'admin'
                    ? 'border-amber-600 bg-amber-950/40 text-amber-200'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-secondary)]'
                }`}
              >
                <div>
                  <div className="font-mono font-bold text-[var(--text-primary)]">System Administrator</div>
                  <div className="text-[11px] text-[var(--text-muted)]">Full administrative capabilities</div>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-400 border border-amber-800">
                  Admin
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

