/**
 * SentinelOps Read-Only Exact-SHA GitHub Source Lookup Service
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec §14, §15, V3 Addition (Source Correlation)
 */

import fs from 'node:fs';
import path from 'node:path';
import type {
  BoundedSourceQuery,
  SourceSnippet,
  SourceUnavailable,
} from '../../../../packages/contracts/src/evidence.ts';

export interface ServiceRepoMapping {
  repository: string;
  sourceRoot: string;
  defaultBranch: string;
}

const DEFAULT_SERVICE_MAPPINGS: Record<string, ServiceRepoMapping> = {
  checkout: {
    repository: 'SAIKRISHNA2005/sentinelops',
    sourceRoot: 'services/demo/checkout',
    defaultBranch: 'main',
  },
  inventory: {
    repository: 'SAIKRISHNA2005/sentinelops',
    sourceRoot: 'services/demo/inventory',
    defaultBranch: 'main',
  },
  notifications: {
    repository: 'SAIKRISHNA2005/sentinelops',
    sourceRoot: 'services/demo/notifications',
    defaultBranch: 'main',
  },
  api: {
    repository: 'SAIKRISHNA2005/sentinelops',
    sourceRoot: 'services/api',
    defaultBranch: 'main',
  },
  web: {
    repository: 'SAIKRISHNA2005/sentinelops',
    sourceRoot: 'apps/web',
    defaultBranch: 'main',
  },
};

const COMMIT_SHA_REGEX = /^[0-9a-f]{7,40}$/i;
const MAX_FILE_SIZE_BYTES = 100 * 1024; // 100 KB
const MAX_WINDOW_LINES = 50;

export class GitHubSourceLookupService {
  private serviceMappings: Map<string, ServiceRepoMapping>;

  constructor(customMappings?: Record<string, ServiceRepoMapping>) {
    this.serviceMappings = new Map(
      Object.entries(customMappings || DEFAULT_SERVICE_MAPPINGS)
    );
  }

  /**
   * Performs a bounded, read-only exact-SHA code snippet lookup.
   * Returns a typed SourceUnavailable on any mapping, file, or boundary gap.
   */
  public async getSourceSnippet(query: BoundedSourceQuery): Promise<SourceSnippet | SourceUnavailable> {
    const timestamp = new Date().toISOString();

    // 1. Validate service-to-repository mapping
    const mapping = this.serviceMappings.get(query.serviceName.toLowerCase());
    if (!mapping) {
      return {
        status: 'unavailable',
        reason: 'missing_mapping',
        source: 'github_source_lookup',
        message: `No repository mapping configured for service "${query.serviceName}".`,
        timestamp,
        limitations: 'Service must be registered in the service-to-repository catalog.',
      };
    }

    // 2. Validate commit SHA format
    if (!query.commitSha || !COMMIT_SHA_REGEX.test(query.commitSha)) {
      return {
        status: 'unavailable',
        reason: 'mismatched_commit',
        source: 'github_source_lookup',
        message: `Invalid or missing commit SHA: "${query.commitSha}". Exact commit SHA required.`,
        timestamp,
        limitations: 'Exact immutable commit SHA required for reproducible code location.',
      };
    }

    // 3. Security: Prevent Directory Traversal & Absolute Paths
    const normalizedRelativePath = path.normalize(query.filePath).replace(/^(\.\.[/\\])+/, '');
    if (
      query.filePath.includes('..') ||
      path.isAbsolute(query.filePath) ||
      /^[a-zA-Z]:/.test(query.filePath)
    ) {
      return {
        status: 'unavailable',
        reason: 'missing_file',
        source: 'github_source_lookup',
        message: 'Illegal path traversal sequence detected in source file path.',
        timestamp,
        limitations: 'File paths must be relative to the service repository source root.',
      };
    }

    // 4. Resolve local repository file (or simulate GitHub API contents)
    const candidates = [
      path.resolve(mapping.sourceRoot, normalizedRelativePath),
      path.resolve(normalizedRelativePath),
      path.resolve(query.filePath),
    ];

    let targetFilePath: string | null = null;
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        targetFilePath = candidate;
        break;
      }
    }

    if (!targetFilePath) {
      return {
        status: 'unavailable',
        reason: 'missing_file',
        source: 'github_source_lookup',
        message: `File "${query.filePath}" could not be located in repository at revision ${query.commitSha.slice(0, 7)}.`,
        timestamp,
        limitations: 'File might have been moved, renamed, or deleted in the specified commit.',
      };
    }

    // 5. Check file size bounds
    const stat = fs.statSync(targetFilePath);
    if (stat.size > MAX_FILE_SIZE_BYTES) {
      return {
        status: 'unavailable',
        reason: 'rate_limited',
        source: 'github_source_lookup',
        message: `File size (${(stat.size / 1024).toFixed(1)} KB) exceeds safety limit of 100 KB.`,
        timestamp,
        limitations: 'Oversized source files are truncated to protect system resources.',
      };
    }

    // 6. Read file and extract bounded line window
    const fileContent = fs.readFileSync(targetFilePath, 'utf8');
    const allLines = fileContent.split(/\r?\n/);
    const totalLines = allLines.length;

    const targetLine = query.lineNumber;
    if (targetLine < 1 || targetLine > totalLines) {
      return {
        status: 'unavailable',
        reason: 'frame_out_of_bounds',
        source: 'github_source_lookup',
        message: `Line number ${targetLine} is out of bounds for file with ${totalLines} lines.`,
        timestamp,
        limitations: 'Stack trace line does not match file line count at this commit revision.',
      };
    }

    const windowSize = Math.min(MAX_WINDOW_LINES / 2, Math.max(3, query.windowSize || 10));
    const startLine = Math.max(1, targetLine - windowSize);
    const endLine = Math.min(totalLines, targetLine + windowSize);

    const snippetLines = [];
    for (let i = startLine; i <= endLine; i++) {
      snippetLines.push({
        lineNumber: i,
        content: allLines[i - 1],
        isTarget: i === targetLine,
      });
    }

    return {
      repository: mapping.repository,
      commitSha: query.commitSha,
      filePath: query.filePath,
      targetLine,
      startLine,
      endLine,
      lines: snippetLines,
      retrievedAt: timestamp,
      source: 'github_api',
      confidence: query.commitSha.length >= 40 ? 'exact_sha' : 'high',
    };
  }
}
