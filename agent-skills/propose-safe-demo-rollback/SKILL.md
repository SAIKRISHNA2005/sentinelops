# Skill: Propose Safe Demo Rollback

> **ID:** `propose-safe-demo-rollback`  
> **Type:** Declarative SRE Investigation Skill  
> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Active  

## Description
Generates a simulated remediation proposal to roll back an identified faulty deployment revision to a known healthy baseline commit SHA.

## Invariant Triggers
- Primary hypothesis with high confidence (>0.75) attributes incident to a deployment change.
- Target service has a known prior stable revision in the deployment ledger.

## Allowed Tools
- `get_recent_deployments`
- `search_runbooks`
- `propose_remediation`

