/**
 * SentinelOps Gitignore Verification Script
 * Asserts must-be-tracked paths are NOT ignored and must-ignore paths ARE ignored.
 * Traceability: Phase 02 hardening, Spec §24.2
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const gitignorePath = path.join(ROOT_DIR, '.gitignore');

if (!fs.existsSync(gitignorePath)) {
  console.error('ERROR: .gitignore not found in repository root');
  process.exit(1);
}

const content = fs.readFileSync(gitignorePath, 'utf-8');
const lines = content
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'));

function isIgnored(filePath) {
  // Check explicit negation first
  for (const line of lines) {
    if (line.startsWith('!')) {
      const negated = line.slice(1);
      if (filePath === negated || filePath.startsWith(negated)) {
        return false;
      }
    }
  }

  // Check ignore rules
  for (const line of lines) {
    if (line.startsWith('!')) continue;

    // Directory match
    if (line.endsWith('/')) {
      const dirPattern = line.slice(0, -1);
      if (filePath === dirPattern || filePath.startsWith(dirPattern + '/')) {
        return true;
      }
    }

    // Extension match (*.ext)
    if (line.startsWith('*.')) {
      const ext = line.slice(1);
      if (filePath.endsWith(ext)) {
        return true;
      }
    }

    // Suffix wildcard match (prefix*)
    if (line.endsWith('*') && !line.startsWith('*')) {
      const prefix = line.slice(0, -1);
      const fileName = path.basename(filePath);
      if (fileName.startsWith(prefix) || filePath.startsWith(prefix)) {
        return true;
      }
    }

    // Exact match
    if (line === filePath || path.basename(filePath) === line) {
      return true;
    }

    // .env.* matching
    if (line === '.env.*' && (path.basename(filePath).startsWith('.env.') || filePath.startsWith('.env.'))) {
      return true;
    }
  }
  return false;
}

const mustBeTracked = [
  '.env.example',
  'apps/web/.env.example',
  'pnpm-workspace.yaml',
  'package.json',
  'database/migrations/001_initial_schema.sql',
  'README.md',
  'SECURITY.md',
  'AGENTS.md',
  'STATUS.md',
];

const mustBeIgnored = [
  '.env',
  '.env.local',
  '.env.production',
  'apps/web/.env',
  'node_modules/pkg/index.js',
  'dist/main.js',
  '.next/server.js',
  'secret.pem',
  'private.key',
  'terraform.tfstate',
  'terraform.tfstate.backup',
];

console.log('=== Checking Gitignore Rules ===');
let failed = false;

for (const file of mustBeTracked) {
  if (isIgnored(file)) {
    console.error(`FAIL: Must-be-tracked file "${file}" is incorrectly ignored by .gitignore`);
    failed = true;
  } else {
    console.log(`PASS: Tracked file "${file}" is correctly preserved`);
  }
}

for (const file of mustBeIgnored) {
  if (!isIgnored(file)) {
    console.error(`FAIL: Must-be-ignored file "${file}" is NOT ignored by .gitignore`);
    failed = true;
  } else {
    console.log(`PASS: Sensitive/generated file "${file}" is correctly ignored`);
  }
}

if (failed) {
  console.error('\nGitignore verification FAILED.');
  process.exit(1);
} else {
  console.log('\nGitignore verification PASSED cleanly.');
}
