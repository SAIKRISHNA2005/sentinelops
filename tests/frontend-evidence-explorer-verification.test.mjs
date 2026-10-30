/**
 * Automated Verification Suite: Frontend Evidence Explorer, Code-Location UI & Badges
 * Traceability: Spec §6 Feature 5, §10, §14, §15, Appendix E.3, E.4, F.2, F.3, N.1
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Suite 1: ConfidenceBadge & ProfileBadge Component Invariants (Spec §10, ADR-005)', async () => {
  const confidenceBadgePath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'evidence', 'ConfidenceBadge.tsx');
  const profileBadgePath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'evidence', 'ProfileBadge.tsx');

  it('ConfidenceBadge.tsx exists and renders exact_sha, high, approximate, and low levels', () => {
    assert.ok(fs.existsSync(confidenceBadgePath), 'ConfidenceBadge.tsx must exist');
    const content = fs.readFileSync(confidenceBadgePath, 'utf-8');
    assert.ok(content.includes('EXACT-SHA'), 'Must render EXACT-SHA label');
    assert.ok(content.includes('HIGH CONFIDENCE'), 'Must render HIGH CONFIDENCE label');
    assert.ok(content.includes('APPROXIMATE'), 'Must render APPROXIMATE label');
    assert.ok(content.includes('LOW CONFIDENCE'), 'Must render LOW CONFIDENCE label');
    assert.ok(content.includes('data-testid="confidence-badge"'), 'Must have data-testid');
  });

  it('ProfileBadge.tsx exists and supports Profile H, Profile L, and Profile E tokens', () => {
    assert.ok(fs.existsSync(profileBadgePath), 'ProfileBadge.tsx must exist');
    const content = fs.readFileSync(profileBadgePath, 'utf-8');
    assert.ok(content.includes('PROFILE H: HOSTED FIXTURE'), 'Must support Profile H');
    assert.ok(content.includes('PROFILE L: DOCKER COMPOSE'), 'Must support Profile L');
    assert.ok(content.includes('PROFILE E: EC2 LIVE PROOF'), 'Must support Profile E');
    assert.ok(content.includes('data-testid="profile-badge"'), 'Must have data-testid');
  });
});

describe('Suite 2: CodeLocationViewer & Bounded Source Code Inspection (Spec §14, §15)', async () => {
  const viewerPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'evidence', 'CodeLocationViewer.tsx');

  it('CodeLocationViewer.tsx exists and enforces bounded line windows and targetLine highlights', () => {
    assert.ok(fs.existsSync(viewerPath), 'CodeLocationViewer.tsx must exist');
    const content = fs.readFileSync(viewerPath, 'utf-8');
    assert.ok(content.includes('data-testid="code-location-viewer"'), 'Must have root testid');
    assert.ok(content.includes('data-is-target'), 'Must flag target stack-frame line');
    assert.ok(content.includes('Bounded Window'), 'Must display bounded window bounds');
    assert.ok(content.includes('max 50'), 'Must cap line count at 50');
    assert.ok(content.includes('Exact Immutable Revision Verified'), 'Must indicate exact SHA revision check');
  });

  it('CodeLocationViewer includes copyable commit SHA and safety memory boundary notices', () => {
    const content = fs.readFileSync(viewerPath, 'utf-8');
    assert.ok(content.includes('navigator.clipboard.writeText'), 'Must provide one-click SHA copy');
    assert.ok(content.includes('Bounded read-only window capped at 50 lines to prevent memory exhaustion'), 'Must enforce memory safety boundary');
  });
});

describe('Suite 3: SourceUnavailableCard & Degraded State Transparency (Spec Appendix N.1)', async () => {
  const cardPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'evidence', 'SourceUnavailableCard.tsx');

  it('SourceUnavailableCard.tsx exists and renders typed degraded reasons without fabricated zeroes', () => {
    assert.ok(fs.existsSync(cardPath), 'SourceUnavailableCard.tsx must exist');
    const content = fs.readFileSync(cardPath, 'utf-8');
    assert.ok(content.includes('data-testid="source-unavailable-card"'), 'Must have testid');
    assert.ok(content.includes('Telemetry Provider Offline'), 'Must translate provider_unavailable');
    assert.ok(content.includes('Query Timed Out'), 'Must translate provider_timeout');
    assert.ok(content.includes('Source File Not Found in Revision'), 'Must translate missing_file');
    assert.ok(content.includes('Stack Frame Line Out of Bounds'), 'Must translate frame_out_of_bounds');
    assert.ok(content.includes('Design Boundary:'), 'Must show design boundary limitations');
  });
});

describe('Suite 4: EvidenceExplorer & Mandatory Deployment Correlation Notice (Spec §14)', async () => {
  const explorerPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'evidence', 'EvidenceExplorer.tsx');

  it('EvidenceExplorer.tsx exists and embeds the mandatory correlation notice on deployment items', () => {
    assert.ok(fs.existsSync(explorerPath), 'EvidenceExplorer.tsx must exist');
    const content = fs.readFileSync(explorerPath, 'utf-8');
    assert.ok(content.includes('data-testid="evidence-explorer"'), 'Must have evidence-explorer testid');
    assert.ok(content.includes('data-testid="deployment-correlation-warning"'), 'Must have deployment correlation warning testid');
    assert.ok(
      content.includes('Correlation only: Temporal proximity does NOT prove causal responsibility.'),
      'Must contain the mandatory correlation disclaimer text'
    );
  });

  it('EvidenceExplorer provides explainable scoring drawer with 4-part weight breakdown', () => {
    const content = fs.readFileSync(explorerPath, 'utf-8');
    assert.ok(content.includes('Time Proximity (40%)'), 'Must display 40% time proximity weight');
    assert.ok(content.includes('Topology Match (25%)'), 'Must display 25% topology weight');
    assert.ok(content.includes('Severity Level (20%)'), 'Must display 20% severity weight');
    assert.ok(content.includes('Signature Novelty (15%)'), 'Must display 15% signature novelty weight');
  });

  it('EvidenceExplorer renders deterministic diagnostics and signal tabs', () => {
    const content = fs.readFileSync(explorerPath, 'utf-8');
    assert.ok(content.includes('data-testid="diagnostic-finding-card"'), 'Must render diagnostic finding card');
    assert.ok(content.includes('Deterministic Diagnostic Engine (Rule-Based, Non-AI)'), 'Must indicate non-AI diagnostic rules');
    assert.ok(content.includes('evidence-tab-all'), 'Must have all signals tab');
    assert.ok(content.includes('evidence-tab-metrics'), 'Must have metrics tab');
    assert.ok(content.includes('evidence-tab-logs'), 'Must have logs tab');
    assert.ok(content.includes('evidence-tab-deployments'), 'Must have deployments tab');
    assert.ok(content.includes('evidence-tab-github_source'), 'Must have source locations tab');
  });
});

describe('Suite 5: Strongly Typed ApiClient Evidence Extensions', async () => {
  const { ApiClient } = await import('../apps/web/lib/api-client.ts');

  it('ApiClient exposes previewIncidentEvidence, getServiceMetrics, getServiceLogs, and lookupSourceSnippet', () => {
    const client = new ApiClient();
    assert.strictEqual(typeof client.previewIncidentEvidence, 'function', 'Must have previewIncidentEvidence');
    assert.strictEqual(typeof client.getServiceMetrics, 'function', 'Must have getServiceMetrics');
    assert.strictEqual(typeof client.getServiceLogs, 'function', 'Must have getServiceLogs');
    assert.strictEqual(typeof client.lookupSourceSnippet, 'function', 'Must have lookupSourceSnippet');
  });
});

describe('Suite 6: Incident Workspace Integration & Zero Secrets Audit', async () => {
  const incidentPagePath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx');

  it('Incident detail page integrates EvidenceExplorer component with fallback resilience', () => {
    assert.ok(fs.existsSync(incidentPagePath), 'incidents/[id]/page.tsx must exist');
    const content = fs.readFileSync(incidentPagePath, 'utf-8');
    assert.ok(content.includes('<EvidenceExplorer'), 'Must render EvidenceExplorer in JSX');
    assert.ok(content.includes('FALLBACK_EVIDENCE_PACKAGE'), 'Must define FALLBACK_EVIDENCE_PACKAGE for Profile H resilience');
    assert.ok(content.includes('handleLookupSource'), 'Must bind source lookup handler');
    assert.ok(content.includes('handleRefreshEvidencePreview'), 'Must bind evidence preview refresh handler');
  });

  it('Zero secrets present in newly introduced frontend evidence components', () => {
    const filesToCheck = [
      'apps/web/components/evidence/ConfidenceBadge.tsx',
      'apps/web/components/evidence/ProfileBadge.tsx',
      'apps/web/components/evidence/SourceUnavailableCard.tsx',
      'apps/web/components/evidence/CodeLocationViewer.tsx',
      'apps/web/components/evidence/EvidenceExplorer.tsx',
      'apps/web/lib/api-client.ts',
      'apps/web/app/incidents/[id]/page.tsx',
    ];

    const secretPatterns = [
      /ghp_[a-zA-Z0-9]{36}/,
      /AKIA[0-9A-Z]{16}/,
      /eyJhbGciOi[a-zA-Z0-9_\-.]+\.[a-zA-Z0-9_\-.]+\.[a-zA-Z0-9_\-.]*/,
      /postgres:\/\/[^:]+:[^@]+@/,
    ];

    for (const relPath of filesToCheck) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf-8');

      for (const pattern of secretPatterns) {
        assert.ok(!pattern.test(content), `Found potential secret matching ${pattern} in ${relPath}`);
      }
    }
  });
});

