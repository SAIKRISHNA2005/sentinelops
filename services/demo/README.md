# SentinelOps Demo Microservices

> **Scope:** Synthetic target microservices for incident simulation and chaos testing  
> **Lead Owner:** Shylesh Kumar (Frontend & Product Lead)  
> **Traceability:** Spec §18, Appendix E.1  

---

## Services & Ports

1. **Checkout Service (`checkout`):**
   - Port: `3002` (127.0.0.1)
   - Endpoints: `/health`, `/simulate-failure`
2. **Inventory Service (`inventory`):**
   - Port: `3003` (127.0.0.1)
   - Endpoints: `/health`, `/simulate-starvation`
3. **Notifications Service (`notifications`):**
   - Port: `3004` (127.0.0.1)
   - Endpoints: `/health`, `/simulate-timeout`

## Usage

These services run as lightweight, non-root Node.js containers in Profile L (`docker-compose.yml`) to generate anomaly signals for LangGraph investigations.

