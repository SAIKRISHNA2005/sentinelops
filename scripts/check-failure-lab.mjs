/**
 * Failure Lab Traceability Verification Script
 * Traceability: Spec Appendix P.5, §15, §25
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 *
 * Invariant: Fails if any Appendix P.5 failure scenario is missing from docs/failure-lab.md
 * or has no mapped test case in tests/failure-lab-verification.test.mjs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const REQUIRED_CASES = [
  'FL-01', 'FL-02', 'FL-03', 'FL-04', 'FL-05',
  'FL-06', 'FL-07', 'FL-08', 'FL-09', 'FL-10',
  'FL-11', 'FL-12', 'FL-13', 'FL-14', 'FL-15',
  'FL-16', 'FL-17', 'FL-18', 'FL-19', 'FL-20',
  'FL-21', 'FL-22', 'FL-23', 'FL-24', 'FL-25',
  'FL-26', 'FL-27', 'FL-28', 'FL-29',
];

console.log('=== Checking Failure Lab Traceability (Appendix P.5) ===\n');

// 1. Verify docs/failure-lab.md exists
const docPath = path.join(REPO_ROOT, 'docs', 'failure-lab.md');
if (!fs.existsSync(docPath)) {
  console.error(`ERROR: docs/failure-lab.md does not exist at ${docPath}`);
  process.exit(1);
}

const docContent = fs.readFileSync(docPath, 'utf8');

// 2. Verify all cases are present in documentation
const missingInDoc = [];
for (const caseId of REQUIRED_CASES) {
  if (!docContent.includes(`**${caseId}**`)) {
    missingInDoc.push(caseId);
  }
}

if (missingInDoc.length > 0) {
  console.error(`ERROR: Missing cases in docs/failure-lab.md: ${missingInDoc.join(', ')}`);
  process.exit(1);
}
console.log(`PASS: All ${REQUIRED_CASES.length} Appendix P.5 cases documented in docs/failure-lab.md`);

// 3. Verify test file exists
const testPath = path.join(REPO_ROOT, 'tests', 'failure-lab-verification.test.mjs');
if (!fs.existsSync(testPath)) {
  console.error(`ERROR: tests/failure-lab-verification.test.mjs does not exist at ${testPath}`);
  process.exit(1);
}

const testContent = fs.readFileSync(testPath, 'utf8');

// 4. Verify each case has a corresponding test definition
const missingInTests = [];
for (const caseId of REQUIRED_CASES) {
  if (!testContent.includes(caseId)) {
    missingInTests.push(caseId);
  }
}

if (missingInTests.length > 0) {
  console.error(`ERROR: Missing tests for Failure Lab cases: ${missingInTests.join(', ')}`);
  process.exit(1);
}
console.log(`PASS: All ${REQUIRED_CASES.length} Appendix P.5 cases mapped to automated test assertions.`);
console.log('\nFailure Lab Traceability check PASSED cleanly.');
process.exit(0);

