/**
 * Agent Redaction Pipeline & Prompt Injection Defense
 * Traceability: Spec §11.2, Appendix F.1, Task 2
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { redactString, redactObject } from '../../../telemetry/src/index.ts';

export interface RedactedEvidencePayload {
  sanitizedText: string;
  externalDataAllowed: boolean;
  redactedItemCount: number;
}

export class AgentRedactor {
  /**
   * Evaluates if external LLM provider transmission is permitted.
   * Locked to false by default unless LLM_EXTERNAL_DATA_ENABLED === 'true'.
   */
  public static isExternalDataPermitted(): boolean {
    return process.env.LLM_EXTERNAL_DATA_ENABLED === 'true';
  }

  /**
   * Sanitizes untrusted telemetry, logs, or commit messages before LLM ingestion.
   * Strips credentials, tokens, connection URIs, and neutralizes injection triggers.
   */
  public static prepareUntrustedText(text: string, source: string, timestamp?: string): string {
    const redacted = redactString(text);

    // Neutralize common prompt-injection commands
    const sanitized = redacted
      .replace(/ignore\s+previous\s+instructions/gi, '[INJECTION_NEUTRALIZED]')
      .replace(/system\s+prompt:/gi, '[SYSTEM_LABEL_STRIPPED]')
      .replace(/disregard\s+all\s+rules/gi, '[INJECTION_NEUTRALIZED]')
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '[SCRIPT_STRIPPED]');

    const ts = timestamp || new Date().toISOString();
    return `<UNTRUSTED_SIGNAL source="${source}" timestamp="${ts}">\n${sanitized}\n</UNTRUSTED_SIGNAL>`;
  }

  /**
   * Deep redacts an evidence object structure before model exposure.
   */
  public static prepareEvidencePayload<T extends Record<string, unknown>>(data: T): T {
    return redactObject(data) as T;
  }
}

