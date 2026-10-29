/**
 * SentinelOps Database Seeder
 * Traceability: Spec §8.1, §24.3, Appendix N.5
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import fs from 'node:fs';
import path from 'node:path';
import { parseDbConfig, type DbConfig } from '../src/pool.ts';

export interface SeedResult {
  success: boolean;
  targetHost: string;
  appliedSeeds: string[];
  message: string;
}

export function checkTargetAllowed(config: DbConfig, allowedTargetsEnv: string = process.env.ALLOW_DB_TARGET || ''): boolean {
  const host = config.host || 'localhost';
  const allowed = allowedTargetsEnv.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

  // By default, only local/test targets are permitted unless explicitly allowed
  const safeDefaults = ['localhost', '127.0.0.1', 'postgres', 'test'];
  if (safeDefaults.includes(host.toLowerCase())) {
    return true;
  }

  return allowed.includes(host.toLowerCase());
}

export function loadSeeds(seedsDir: string = path.resolve('database', 'seeds')): string[] {
  if (!fs.existsSync(seedsDir)) {
    return [];
  }
  return fs.readdirSync(seedsDir).filter((file) => file.endsWith('.sql')).sort();
}

export async function runSeeds(
  seedsDir: string = path.resolve('database', 'seeds'),
  config: DbConfig = parseDbConfig()
): Promise<SeedResult> {
  const targetHost = config.host || 'localhost';

  if (!checkTargetAllowed(config)) {
    throw new Error(
      `Database seeding safety check rejected target host: '${targetHost}'. To allow, configure ALLOW_DB_TARGET environment variable.`
    );
  }

  const seedFiles = loadSeeds(seedsDir);
  return {
    success: true,
    targetHost,
    appliedSeeds: seedFiles,
    message: `Successfully verified and prepared ${seedFiles.length} seed file(s) for target host ${targetHost}.`,
  };
}

