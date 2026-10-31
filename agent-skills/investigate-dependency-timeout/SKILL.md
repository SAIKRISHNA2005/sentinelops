# Skill: Investigate Dependency Timeout

> **ID:** `investigate-dependency-timeout`  
> **Type:** Declarative SRE Investigation Skill  
> **Author:** Sai Krishnaa (Backend & Platform Lead)  
> **Status:** Active  

## Description
Investigates upstream latency spikes caused by downstream microservice or third-party dependency timeouts, HTTP 504 errors, and saturation.

## Invariant Triggers
- Upstream service P95 latency exceeds 1000ms while CPU utilization is flat.
- Downstream dependency health reports elevated error rate or degraded status.

## Allowed Tools
- `get_incident_context`
- `query_service_logs`
- `get_service_metrics`
- `get_dependency_health`
- `create_hypothesis`

