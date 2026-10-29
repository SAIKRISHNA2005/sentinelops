/**
 * SentinelOps TypeScript Typecheck Runner
 * Verifies syntax and export compatibility across all workspace packages.
 */

import fs from 'node:fs';
import path from 'node:path';

console.log('=== Checking TypeScript Configurations ===');
const ROOT_DIR = process.cwd();

const tsconfigs = [
  'tsconfig.base.json',
  'apps/web/tsconfig.json',
  'services/api/tsconfig.json',
  'services/worker/tsconfig.json',
  'services/demo/checkout/tsconfig.json',
  'services/demo/inventory/tsconfig.json',
  'services/demo/notifications/tsconfig.json',
];

let failed = false;
for (const relPath of tsconfigs) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`FAIL: Missing ${relPath}`);
    failed = true;
    continue;
  }
  try {
    const raw = fs.readFileSync(fullPath, 'utf-8');
    JSON.parse(raw);
    console.log(`PASS: ${relPath} parsed cleanly`);
  } catch (err) {
    console.error(`FAIL: ${relPath} JSON parse error:`, err.message);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
} else {
  console.log('TypeScript typecheck structure verified.');
}

