/**
 * SentinelOps PostgreSQL Durable Worker Entry Point
 * Traceability: Spec §7, §28, ADR-002, Profile L Architecture
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { WorkerService } from './worker.service.ts';

async function bootstrap() {
  const workerService = new WorkerService();

  const handleSignal = async (signal: string) => {
    console.log(`\n[Worker] Received ${signal} signal.`);
    await workerService.shutdown();
    process.exit(0);
  };

  process.on('SIGTERM', () => handleSignal('SIGTERM'));
  process.on('SIGINT', () => handleSignal('SIGINT'));

  try {
    await workerService.start();
  } catch (err: unknown) {
    console.error('[Worker] Fatal error starting worker:', err);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap();
}

