/**
 * SentinelOps Hosted Backend API Smoke Test Runner
 * Executes automated HTTP verification against Profile H deployed Render web service.
 * Traceability: Spec Section 4, Section 28, ADR-005, Profile H Acceptance
 * Author: Sai Krishnaa (Backend & Platform Lead)
 */

const DEFAULT_TARGET_URL = process.env.TARGET_URL || process.env.RENDER_API_URL || 'https://sentinelops-api-ug89.onrender.com';
const ALLOWED_ORIGIN = process.env.FRONTEND_URL || 'https://sentinelops-black.vercel.app';

console.log(`=== SentinelOps Hosted Backend Smoke Verification ===`);
console.log(`Target URL: ${DEFAULT_TARGET_URL}`);
console.log(`Allowed Origin: ${ALLOWED_ORIGIN}\n`);

async function runCheck(name, url, options = {}, validator) {
  const start = Date.now();
  try {
    const res = await fetch(url, options);
    const duration = Date.now() - start;
    const bodyText = await res.text();
    let body = null;
    try {
      body = JSON.parse(bodyText);
    } catch {
      body = bodyText;
    }

    const isValid = validator(res, body);
    if (isValid) {
      console.log(`PASS: [${res.status}] ${name} (${duration}ms)`);
      return { name, status: 'PASS', httpStatus: res.status, duration };
    } else {
      console.error(`FAIL: [${res.status}] ${name} (${duration}ms) — validation assertion failed`);
      return { name, status: 'FAIL', httpStatus: res.status, duration, error: 'Assertion failed' };
    }
  } catch (err) {
    const duration = Date.now() - start;
    console.error(`FAIL: [ERR] ${name} (${duration}ms) — ${err.message}`);
    return { name, status: 'FAIL', httpStatus: 0, duration, error: err.message };
  }
}

async function main() {
  const results = [];

  // Check 1: Liveness Probe
  results.push(await runCheck(
    'Liveness Health Probe',
    `${DEFAULT_TARGET_URL}/health/liveness`,
    { headers: { 'Accept': 'application/json' } },
    (res, body) => res.status === 200 && (body.status === 'up' || body.status === 'ok')
  ));

  // Check 2: Ping & Profile Invariant Probe
  results.push(await runCheck(
    'Ping & Execution Profile Probe',
    `${DEFAULT_TARGET_URL}/health/ping`,
    { headers: { 'Accept': 'application/json' } },
    (res, body) => res.status === 200 && body.status === 'pong' && body.profile === 'hosted_fixture'
  ));

  // Check 3: Monitored Services Catalog Endpoint
  results.push(await runCheck(
    'Services Catalog API',
    `${DEFAULT_TARGET_URL}/api/v1/services`,
    { headers: { 'Accept': 'application/json' } },
    (res, body) => res.status === 200 && (Array.isArray(body) || Array.isArray(body.items))
  ));

  // Check 4: Incidents List Endpoint
  results.push(await runCheck(
    'Incidents Index API',
    `${DEFAULT_TARGET_URL}/api/v1/incidents`,
    { headers: { 'Accept': 'application/json' } },
    (res, body) => res.status === 200 && (Array.isArray(body) || Array.isArray(body.items) || Array.isArray(body.data))
  ));

  // Check 5: Cross-Origin Resource Sharing (CORS) Preflight
  results.push(await runCheck(
    'CORS Preflight Header Options',
    `${DEFAULT_TARGET_URL}/api/v1/services`,
    {
      method: 'OPTIONS',
      headers: {
        'Origin': ALLOWED_ORIGIN,
        'Access-Control-Request-Method': 'GET',
      },
    },
    (res) => res.status === 204 || res.status === 200
  ));

  // Check 6: Unauthenticated Mutating Action Rejection (RBAC Boundary)
  results.push(await runCheck(
    'RBAC Unauthenticated Mutation Rejection',
    `${DEFAULT_TARGET_URL}/api/v1/remediation/proposals/smoke-test-proposal/execute`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'simulate_cache_flush' }),
    },
    (res, body) => (res.status === 401 || res.status === 403 || res.status === 404)
  ));

  console.log(`\n=== Verification Results ===`);
  const allPassed = results.every(r => r.status === 'PASS');
  console.log(`Total checks: ${results.length} | Passed: ${results.filter(r => r.status === 'PASS').length} | Failed: ${results.filter(r => r.status === 'FAIL').length}`);

  if (!allPassed) {
    console.error('\nHosted backend smoke verification FAILED.');
    process.exit(1);
  } else {
    console.log('\nHosted backend smoke verification PASSED.');
  }
}

main().catch(err => {
  console.error('Fatal error during smoke execution:', err);
  process.exit(1);
});