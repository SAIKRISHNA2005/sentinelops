/**
 * Bounded Read-Only Exact-SHA GitHub Source Adapter
 * Traceability: Spec §11.4, Task 3A, Appendix N.1
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { redactString } from '../../../telemetry/src/index.ts';
import type { SourceSnippet, SourceUnavailable } from '../../../contracts/src/index.ts';

export interface BoundedSourceLookupInput {
  repository: string;
  commitSha: string;
  filePath: string;
  targetLine: number;
  windowSize?: number;
}

export class BoundedGitHubSourceAdapter {
  private static readonly COMMIT_SHA_REGEX = /^[0-9a-f]{40}$/i;
  private static readonly MAX_WINDOW_SIZE = 50;

  public static validateAndSanitizePath(filePath: string): string {
    if (!filePath || typeof filePath !== 'string') {
      throw new Error('File path must be a non-empty string');
    }

    // Path traversal check
    if (
      filePath.includes('..') ||
      filePath.startsWith('/') ||
      filePath.startsWith('\\') ||
      /^[a-zA-Z]:/.test(filePath) ||
      filePath.includes('://')
    ) {
      throw new Error(`[Security Violation] Path traversal rejected: "${filePath}"`);
    }

    return filePath.replace(/\\/g, '/');
  }

  public static lookupSourceSnippet(
    input: BoundedSourceLookupInput,
    fileContentFixture?: string
  ): SourceSnippet | SourceUnavailable {
    // 1. Validate 40-character commit SHA
    if (!this.COMMIT_SHA_REGEX.test(input.commitSha)) {
      return {
        status: 'unavailable',
        reason: 'mismatched_commit',
        source: 'github_source_adapter',
        message: `Commit SHA "${input.commitSha}" must be a 40-character hexadecimal SHA-1 string.`,
        timestamp: new Date().toISOString(),
        limitations: 'Exact SHA immutability could not be validated.',
      };
    }

    // 2. Validate sanitized relative file path
    let sanitizedPath: string;
    try {
      sanitizedPath = this.validateAndSanitizePath(input.filePath);
    } catch (err: unknown) {
      return {
        status: 'unavailable',
        reason: 'frame_out_of_bounds',
        source: 'github_source_adapter',
        message: (err as Error).message,
        timestamp: new Date().toISOString(),
        limitations: 'Potentially malicious path traversal detected.',
      };
    }

    // 3. Fallback to fixture or unavailable if file missing
    if (!fileContentFixture) {
      return {
        status: 'unavailable',
        reason: 'missing_file',
        source: 'github_source_adapter',
        message: `Source file "${sanitizedPath}" not found in revision ${input.commitSha.slice(0, 7)}.`,
        timestamp: new Date().toISOString(),
        limitations: 'Repository mapping or branch snapshot unavailable.',
      };
    }

    const lines = fileContentFixture.split(/\r?\n/);
    const totalLines = lines.length;

    if (input.targetLine < 1 || input.targetLine > totalLines) {
      return {
        status: 'unavailable',
        reason: 'frame_out_of_bounds',
        source: 'github_source_adapter',
        message: `Stack frame line ${input.targetLine} exceeds total line count (${totalLines}) of "${sanitizedPath}".`,
        timestamp: new Date().toISOString(),
      };
    }

    // 4. Extract bounded window (capped at 50 lines maximum)
    const window = Math.min(input.windowSize ?? 10, this.MAX_WINDOW_SIZE);
    const startLine = Math.max(1, input.targetLine - window);
    const endLine = Math.min(totalLines, input.targetLine + window);

    const snippetLines = [];
    for (let i = startLine; i <= endLine; i++) {
      const lineContent = lines[i - 1] ?? '';
      // Redact any credentials or secrets in source code before returning to runtime
      const sanitizedLine = redactString(lineContent);
      snippetLines.push({
        lineNumber: i,
        content: sanitizedLine,
        isTarget: i === input.targetLine,
      });
    }

    return {
      repository: input.repository,
      commitSha: input.commitSha,
      filePath: sanitizedPath,
      targetLine: input.targetLine,
      startLine,
      endLine,
      lines: snippetLines,
      retrievedAt: new Date().toISOString(),
      source: 'local_fixture',
      confidence: 'exact_sha',
    };
  }
}

