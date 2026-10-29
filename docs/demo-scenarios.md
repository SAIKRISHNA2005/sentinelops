# SentinelOps Synthetic Demo Scenarios Specification

> **Status:** Authoritative  
> **Traceability:** Spec §6, §14.2, Appendix N.1, Appendix P.4  
> **Author:** Shylesh Kumar (Frontend Lead) & Sai Krishnaa (Backend Lead)  

---

## 1. Overview

SentinelOps defines 5 canonical synthetic failure scenarios to evaluate detection, investigation, and automated remediation without impacting live infrastructure.

In compliance with the **Simulated-Only Remediation** contract, all scenarios run in `simulate` mode, producing realistic telemetry signals and deterministic root cause evidence.

---

## 2. Canonical Scenarios (§14.2)

### Scenario 1: Bad Canary Deployment (`bad-canary-deployment`)
- **Target Service:** `checkout-service`
- **Severity:** Critical
- **Estimated Duration / TTL:** 120s
- **Signals Injected:** Elevated 5xx HTTP response rate (spiking from 0.2% to 18.4%), unhandled exception in `PaymentProcessingService`.
- **Expected Root Cause:** Unhandled billing null pointer exception introduced in commit `c7a18f2` (v2.4.1).
- **Recommended Remediation:** Automated canary traffic rollback to stable revision `v2.4.0`.

### Scenario 2: Connection Pool Saturation (`connection-pool-saturation`)
- **Target Service:** `inventory-service`
- **Severity:** High
- **Estimated Duration / TTL:** 180s
- **Signals Injected:** PgBouncer client waiting pool exhaustion, P99 latency spikes exceeding 3500ms.
- **Expected Root Cause:** Unindexed batch SKU inventory lookup holding open transaction connections.
- **Recommended Remediation:** Transient pool expansion followed by read-replica traffic diversion.

### Scenario 3: Database Row Deadlock (`database-deadlock`)
- **Target Service:** `checkout-service`
- **Severity:** High
- **Estimated Duration / TTL:** 90s
- **Signals Injected:** PostgreSQL `deadlock detected` (SQLSTATE `40P01`) on concurrent order reservations.
- **Expected Root Cause:** Asymmetric row lock acquisition order across cart reservation and voucher redemption tables.
- **Recommended Remediation:** Retry with exponential jitter and transaction lock ordering correction.

### Scenario 4: External Dependency Latency Spike (`dependency-latency-spike`)
- **Target Service:** `checkout-service`
- **Severity:** Critical
- **Estimated Duration / TTL:** 240s
- **Signals Injected:** Upstream payment gateway timeout cascade; queue depth accumulation in orders queue.
- **Expected Root Cause:** Third-party payment provider experiencing degraded P99 response times.
- **Recommended Remediation:** Circuit breaker trip to fallback payment queue.

### Scenario 5: Auth TLS Certificate Expiration (`auth-cert-expiry`)
- **Target Service:** `auth-service`
- **Severity:** Critical
- **Estimated Duration / TTL:** 60s
- **Signals Injected:** TLS handshake failures (`ERR_TLS_CERT_ALTNAME_INVALID`), token generation blockage.
- **Expected Root Cause:** Expired internal mTLS leaf certificate on ingress gateway.
- **Recommended Remediation:** Automated certificate rotation and ingress pod reload.

---

## 3. Execution & Environment Reset

### Running Scenarios via UI
1. Navigate to the **Incidents** command grid or click **Scenarios** in the top navigation bar.
2. Select any of the 5 canonical scenarios.
3. Users with `responder` or `admin` roles click **Trigger Scenario**.
4. A new incident or correlated timeline event is created with the truthful `[SYNTHETIC SCENARIO]` badge.

### Environment Reset via UI
1. Admins click **Reset** in the top navigation bar.
2. Type `RESET DEMO` in the confirmation dialog.
3. Ephemeral scenario runs and synthetic telemetry entries are purged, restoring baseline fixtures.

