/**
 * SentinelOps Synthetic Notifications Microservice
 * Simulates alert notification dispatch and external webhook timeout failures
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import http from 'node:http';

const PORT = parseInt(process.env.PORT || '4003', 10);
const SERVICE_NAME = 'notifications-service';

export function createNotificationsServer() {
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

    // Synthetic Failure Trigger for Demo Scenario
    if (url.pathname === '/api/v1/notifications/simulate-failure') {
      res.writeHead(504);
      res.end(JSON.stringify({
        error: 'GatewayTimeout',
        service: SERVICE_NAME,
        scenario: 'INC-NOTIF-TIMEOUT',
        detail: 'Simulated outbound webhook gateway timeout to Slack/PagerDuty.',
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    // Default notifications route
    if (url.pathname === '/api/v1/notifications' || url.pathname === '/') {
      res.writeHead(200);
      res.end(JSON.stringify({
        service: SERVICE_NAME,
        message: 'Notification router active (ready for synthetic dispatches).',
        timestamp: new Date().toISOString(),
      }));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'NotFound', path: url.pathname }));
  });
}

// Auto-start server only when executed directly as entrypoint (not when imported in tests)
const isDirectEntry = process.argv[1] && process.argv[1].includes('services') && process.argv[1].includes('notifications');
if (isDirectEntry && !process.env.NODE_TEST_CONTEXT) {
  const server = createNotificationsServer();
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
