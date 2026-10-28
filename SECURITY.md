# Security Policy — SentinelOps

## Supported Versions

Only the current primary branch (`main`) is actively supported with security updates.

| Version / Branch | Supported          |
| ---------------- | ------------------ |
| `main`           | :white_check_mark: |
| Feature branches | :x:                |

## Reporting a Vulnerability

The SentinelOps team takes security, tenant isolation, and credential protection seriously. If you discover a security vulnerability, please report it responsibly:

1. **Do not create a public GitHub Issue.**
2. Report the vulnerability privately to the project maintainers via email or GitHub Private Vulnerability Reporting (Security tab -> "Report a vulnerability").
3. Include detailed reproduction steps, proof of concept, affected components, and potential impact.

Maintainers will acknowledge receipt within 48 hours and provide a timeline for remediation.

## Zero-Secrets & Credential Hygiene

SentinelOps enforces a strict zero-secrets policy across all repositories and environments:
- Never commit `.env` files, API keys, database passwords, or private key pairs.
- Public Viewer demo accounts must strictly adhere to the read-only, synthetic-only permission boundary. Public visitors must never receive Responder or Admin capabilities.
- Remediation operations are locked to `REMEDIATION_EXECUTION_MODE=simulate`. Destructive automated infrastructure actions are prohibited.

## Emergency Credential Revocation Protocol

If a secret is inadvertently committed or exposed:
1. **Immediately revoke / rotate** the affected credential at its issuing provider (Supabase, Upstash, OpenRouter, GitHub, AWS).
2. Update local `.env` and hosted provider environment variables with the rotated secret.
3. Assume any exposed credential is compromised; rewriting Git history does not undo remote exposure.
4. Review provider audit logs for anomalous activity.

