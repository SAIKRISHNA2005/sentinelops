import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '../components/providers/AppProviders';
import { Navbar } from '../components/navigation/Navbar';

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

        <AppProviders>
          {/* Global Navigation Header (role="banner") */}
          <Navbar />

          {/* Main Content Area with Landmark Role */}
          <main id="main-content" role="main" className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
            {children}
          </main>
        </AppProviders>

        {/* Footer with Contract & Proof Meta */}
        <footer role="contentinfo" className="border-t border-[var(--border-subtle)] bg-[var(--surface-surface)] py-4 px-4 text-xs text-[var(--text-muted)]">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>SentinelOps Autonomous SRE • Spec Appendix Q.3 Compliant</span>
            <span className="font-mono">Profile H: Hosted Fixture Mode (Simulated Actions Only)</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
