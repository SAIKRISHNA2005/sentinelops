import type { Metadata } from 'next';
import './globals.css';
import { ColdStartRadar } from '../components/system/ColdStartRadar.tsx';

export const metadata: Metadata = {
  title: 'SentinelOps — Autonomous SRE Engine',
  description: 'Automated Incident Triage and Simulated Remediation with Guardrails',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[var(--surface-base)] text-[var(--text-primary)] antialiased font-sans flex flex-col">
        {/* Skip to Main Content for WCAG 2.1 AA Compliance */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--accent-primary)] focus:text-[var(--surface-base)] focus:rounded focus:outline-none"
        >
          Skip to main content
        </a>

        {/* Global Navigation Header */}
        <header
          role="banner"
          className="border-b border-[var(--border-subtle)] bg-[var(--surface-surface)]/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            {/* Platform Brand & Profile Indicator */}
            <div className="flex items-center gap-3">
              <a href="/" className="flex items-center gap-2 group focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] rounded">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--status-investigating)] shadow-[0_0_8px_var(--status-investigating)]" aria-hidden="true" />
                <span className="font-mono font-bold tracking-wider text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  SENTINEL<span className="text-[var(--accent-primary)]">OPS</span>
                </span>
              </a>

              <span
                className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium border border-[var(--status-mitigated)]/40 text-[var(--status-mitigated)] bg-[var(--status-mitigated)]/10"
                title="Current runtime profile: Profile H (Hosted Public Demo with synthetic fixtures)"
              >
                PROFILE H • HOSTED FIXTURE
              </span>
            </div>

            {/* Navigation Links */}
            <nav role="navigation" aria-label="Main Navigation" className="flex items-center gap-1 sm:gap-4 text-sm font-medium">
              <a
                href="/"
                className="px-2.5 py-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              >
                Dashboard
              </a>
              <a
                href="/incidents"
                className="px-2.5 py-1.5 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              >
                Incidents
              </a>
            </nav>

            {/* Cold Start Radar & Role Indicator */}
            <div className="flex items-center gap-3">
              <ColdStartRadar />

              <div
                className="px-2.5 py-1 rounded text-xs font-mono border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-secondary)]"
                title="Public demonstration role with read-only privileges"
              >
                Role: <span className="text-[var(--text-primary)] font-semibold">Viewer</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Console Viewport */}
        <main id="main-content" role="main" className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>

        {/* Global Footer with Honest Architecture Disclaimer */}
        <footer
          role="contentinfo"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-base)] py-4 px-4 text-center text-xs text-[var(--text-muted)] font-mono"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              SentinelOps Autonomous SRE Platform • Architecture v5.0
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
              <span>Remediation Mode: <strong className="text-[var(--text-secondary)]">SIMULATE ONLY</strong></span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

