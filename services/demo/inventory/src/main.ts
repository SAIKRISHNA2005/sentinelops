/**
 * SentinelOps Synthetic Inventory Microservice
 * Simulates warehouse inventory queries and database connection pool starvation
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import http from 'node:http';

const PORT = parseInt(process.env.PORT || '4002', 10);
const SERVICE_NAME = 'inventory-service';

export function createInventoryServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('X-Service-Name', SERVICE_NAME);

    // Health Diagnostic Probe
    if (url.pathname === '/health' || url.pathname === '/api/v1/health') {
      res.writeHead(200);
      res.end(JSON.stringify({
        status: 'healthy',
        service: SERVICE_NAME,
        version: '1.0.0',
        port: PORT,
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    // Synthetic Failure Trigger for Demo Scenario (INC-0002: Pool Starvation)
    if (url.pathname === '/api/v1/inventory/simulate-failure') {
      res.writeHead(503);
      res.end(JSON.stringify({
        error: 'ConnectionPoolTimeout',
        service: SERVICE_NAME,
        scenario: 'INC-0002',
        detail: 'Simulated PostgreSQL connection pool exhaustion: all 20 connections held by slow catalog queries.',
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    // Default inventory route
    if (url.pathname === '/api/v1/inventory' || url.pathname === '/') {
      res.writeHead(200);
      res.end(JSON.stringify({
        service: SERVICE_NAME,
        message: 'Inventory catalog available (128 SKUs active).',
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'NotFound', path: url.pathname }));
  });
}

// Auto-start server only when executed directly as entrypoint (not when imported in tests)
const isDirectEntry = process.argv[1] && process.argv[1].includes('services') && process.argv[1].includes('inventory');
if (isDirectEntry && !process.env.NODE_TEST_CONTEXT) {
  const server = createInventoryServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[${SERVICE_NAME}] Listening on port ${PORT}`);
  });

  const shutdown = () => {
    console.log(`[${SERVICE_NAME}] Shutting down...`);
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
