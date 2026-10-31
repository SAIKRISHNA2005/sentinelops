# Skill: Investigate Bad Deployment

> **ID:** `investigate-bad-deployment`  
> **Type:** Declarative SRE Investigation Skill  
> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Active  

## Description
Analyzes telemetry error spikes and latency degradation occurring within temporal proximity of an application release or deployment event. Correlates commit metadata, error signatures, and stack trace frames.

## Invariant Triggers
- Service error rate rises >5x baseline within 15 minutes of a deployment event.
- Error signatures contain stack frames pointing to newly modified files in the deployment revision.

## Allowed Tools
- `get_incident_context`
- `query_service_logs`
- `get_service_metrics`
- `get_recent_deployments`
- `create_hypothesis`

