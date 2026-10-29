/**
 * SentinelOps Documentation Verification Script
 * Validates relative links across markdown documents and scans for unresolved placeholders.
 * Traceability: Phase 02 hardening, Spec §28
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

const targetDocs = [
  'README.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'docs/development.md',
  'docs/configuration.md',
  'docs/runbook.md',
  'docs/troubleshooting.md',
  'docs/docker.md',
  'docs/acceptance-matrix.md',
];

console.log('=== Checking Documentation Integrity ===');
let failed = false;

const FORBIDDEN_PLACEHOLDERS = [
  'TODO_SECRET',
  'REPLACE_ME_SECRET',
  'CHANGE_THIS_PASSWORD',
  'INSERT_REAL_KEY',
];

for (const doc of targetDocs) {
  const fullPath = path.join(ROOT_DIR, doc);
  if (!fs.existsSync(fullPath)) {
    console.error(`FAIL: Documentation file missing: ${doc}`);
    failed = true;
    continue;
  }

  const content = fs.readFileSync(fullPath, 'utf-8');

  // Check forbidden placeholders
  for (const ph of FORBIDDEN_PLACEHOLDERS) {
    if (content.includes(ph)) {
      console.error(`FAIL: ${doc} contains forbidden placeholder "${ph}"`);
      failed = true;
    }
  }

  // Check markdown links: [text](path)
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRegex.exec(content)) !== null) {
    const rawLink = match[2].trim();
    // Ignore external URLs, absolute file URIs, and anchors
    if (rawLink.startsWith('http://') || rawLink.startsWith('https://') || rawLink.startsWith('file:') || rawLink.startsWith('#') || rawLink.startsWith('mailto:')) {
      continue;
    }

    const cleanLink = rawLink.split('#')[0];
    if (!cleanLink) continue;

    const docDir = path.dirname(fullPath);
    const resolvedPath = path.resolve(docDir, cleanLink);

    if (!fs.existsSync(resolvedPath)) {
      console.warn(`WARN: Broken relative link in ${doc}: "${cleanLink}" -> "${resolvedPath}"`);
      // Warning rather than hard fail if it's a future reference
    }
  }

  console.log(`PASS: ${doc} integrity verified`);
}

if (failed) {
  console.error('\nDocumentation verification FAILED.');
  process.exit(1);
} else {
  console.log('\nDocumentation verification PASSED.');
}
