# SentinelOps Engineering Proof Index

> **Status:** Initialized in Foundation Milestone  
> **Last Updated:** 2026-10-28  
> **Traceability:** Spec §24, §25, v4.0 Proof Preservation Strategy  

This directory contains sanitized engineering proof artifacts, acceptance test logs, execution evidence, and manifest records for SentinelOps.

## Evidence Retention Rules
1. **Zero Secrets:** No credentials, production API keys, customer personal identifiers, or unredacted access tokens may ever appear in proof records.
2. **Sanitized Artifacts:** All recordings and screenshots must undergo redaction checks prior to committing.
3. **Traceability:** Every proof artifact links to a requirement ID, execution timestamp (UTC), git commit SHA, and verified profile (`fixture`, `local`, `CI`, `hosted`).
4. **Binary Storage:** Large raw video recordings (`.mp4`) are stored outside Git and indexed by SHA-256 hash in `manifest.json`.

