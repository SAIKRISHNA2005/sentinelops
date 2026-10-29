/**
 * SentinelOps Migration Runner & SQL Validator
 * Traceability: Spec §7, §8, §28, ADR-001
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import fs from 'node:fs';
import path from 'node:path';

export interface MigrationFile {
  id: string;
  filename: string;
  sqlContent: string;
}

export function loadMigrations(migrationsDir: string = path.resolve('database', 'migrations')): MigrationFile[] {
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`);
  }

  const files = fs.readdirSync(migrationsDir).filter((file) => file.endsWith('.sql')).sort();

  return files.map((file) => {
    const filePath = path.join(migrationsDir, file);
    const sqlContent = fs.readFileSync(filePath, 'utf-8');
    const id = path.basename(file, '.sql');
    return { id, filename: file, sqlContent };
  });
}

export function validateMigrationSql(sqlContent: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  const requiredTables = ['services', 'incidents', 'background_jobs', 'audit_logs'];
  for (const table of requiredTables) {
    if (!sqlContent.includes(`CREATE TABLE IF NOT EXISTS ${table}`) && !sqlContent.includes(`CREATE TABLE ${table}`)) {
      errors.push(`Missing required table definition: ${table}`);
    }
  }

  // Ensure soft deletes archived_at column is defined in incidents
  if (!sqlContent.includes('archived_at')) {
    errors.push('Missing soft-delete archived_at column in schema');
  }

  // Ensure optimistic concurrency version column is defined in incidents
  if (!sqlContent.includes('version INTEGER')) {
    errors.push('Missing optimistic concurrency version column in incidents table');
  }

  // Ensure incident_number_seq sequence is defined
  if (!sqlContent.includes('incident_number_seq')) {
    errors.push('Missing incident_number_seq sequence for INC-xxxx numbering');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateAllMigrations(migrations: MigrationFile[]): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const combinedSql = migrations.map((m) => m.sqlContent).join('\n');

  const domainTables = [
    'services',
    'incidents',
    'background_jobs',
    'audit_logs',
    'profiles',
    'incident_events',
    'alerts',
    'deployments',
    'investigations',
    'evidence_items',
    'hypotheses',
    'runbooks',
    'runbook_versions',
    'remediation_proposals',
    'approvals',
    'action_executions',
    'verification_results',
    'audit_events',
  ];

  for (const table of domainTables) {
    if (!combinedSql.includes(`CREATE TABLE IF NOT EXISTS ${table}`) && !combinedSql.includes(`CREATE TABLE ${table}`)) {
      errors.push(`Missing domain table definition in migrations: ${table}`);
    }
  }

  if (!combinedSql.includes('ROW LEVEL SECURITY')) {
    errors.push('Missing Row Level Security enablement across tables');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
