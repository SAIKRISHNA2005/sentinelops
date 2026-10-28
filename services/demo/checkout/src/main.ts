/**
 * SentinelOps Synthetic Checkout Microservice
 * Simulates checkout latency, order processing, and downstream Redis cache failures
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import http from 'node:http';

const PORT = parseInt(process.env.PORT || '4001', 10);
const SERVICE_NAME = 'checkout-service';

export function createCheckoutServer() {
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

    // Synthetic Failure Trigger for Demo Scenario (INC-0001: Redis Cache Exhaustion)
    if (url.pathname === '/api/v1/checkout/simulate-failure') {
      res.writeHead(503);
      res.end(JSON.stringify({
        error: 'ServiceUnavailable',
        service: SERVICE_NAME,
        scenario: 'INC-0001',
        detail: 'Simulated Redis cache exhaustion: memory fragmentation ratio reached 1.84, cache writes blocking.',
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    // Default checkout route
    if (url.pathname === '/api/v1/checkout' || url.pathname === '/') {
      res.writeHead(200);
      res.end(JSON.stringify({
        service: SERVICE_NAME,
        message: 'Checkout API ready for synthetic order processing.',
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'NotFound', path: url.pathname }));
  });
}

// Auto-start server only when executed directly as entrypoint (not when imported in tests)
const isDirectEntry = process.argv[1] && process.argv[1].includes('services') && process.argv[1].includes('checkout');
if (isDirectEntry && !process.env.NODE_TEST_CONTEXT) {
  const server = createCheckoutServer();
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
