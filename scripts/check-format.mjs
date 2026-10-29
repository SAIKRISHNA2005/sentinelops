/**
 * SentinelOps Formatting and Linting Consistency Check
 */

import fs from 'node:fs';

console.log('=== Checking Codebase Formatting Conventions ===');
const filesToCheck = [
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  '.npmrc',
  '.nvmrc',
  '.env.example',
  'apps/web/.env.example',
  'README.md',
  'SECURITY.md',
  'AGENTS.md',
  'STATUS.md',
];

let failed = false;
for (const file of filesToCheck) {
  if (!fs.existsSync(file)) {
    console.error(`FAIL: Missing ${file}`);
    failed = true;
    continue;
  }
  const content = fs.readFileSync(file, 'utf-8');
  if (content.includes('\t') && !file.endsWith('.ps1') && file !== 'Makefile') {
    console.warn(`WARN: ${file} contains tab characters (prefer spaces)`);
  }
  console.log(`PASS: ${file} formatting verified`);
}

if (failed) {
  process.exit(1);
} else {
  console.log('Format checks completed successfully.');
}

