/**
 * SentinelOps Sensitive Data Redactor Engine
 * Enforces zero-secrets logging and data ingestion per Spec Appendix F.1.
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

export interface RedactorRules {
  maskJwt?: boolean;
  maskApiKeys?: boolean;
  maskEmails?: boolean;
  maskCards?: boolean;
  maskUris?: boolean;
  maskPrivateKeys?: boolean;
  maskScripts?: boolean;
}

export class Redactor {
  // 1. JWT Tokens
  private static readonly JWT_REGEX = /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;

  // 2. API Key patterns (AWS, GitHub, Generic Bearer)
  private static readonly AWS_KEY_REGEX = /\bAKIA[0-9A-Z]{16}\b/g;
  private static readonly GITHUB_TOKEN_REGEX = /\bgh[pousr]_[A-Za-z0-9_]{36,}\b/g;
  private static readonly BEARER_TOKEN_REGEX = /Bearer\s+[A-Za-z0-9_\-\.]{16,}/gi;

  // 3. Email addresses
  private static readonly EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

  // 4. Credit card patterns (13 to 19 digits with optional spaces or dashes)
  private static readonly CARD_REGEX = /\b(?:\d{4}[ -]?){3}\d{4}\b|\b\d{13,19}\b/g;

  // 5. Database and Service Connection URIs containing credentials
  private static readonly URI_REGEX = /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp(?:s)?):\/\/[^\s@]+:[^\s@]+@[^\s\/]+(?:\/[^\s]*)?\b/gi;

  // 6. Asymmetric Private Keys
  private static readonly PRIVATE_KEY_REGEX = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g;

  // 7. Script injection strings
  private static readonly SCRIPT_TAG_REGEX = /<script[\s\S]*?>[\s\S]*?<\/script>/gi;

  /**
   * Luhn algorithm validation for candidate credit card numbers
   */
  private static isValidLuhn(candidate: string): boolean {
    const cleaned = candidate.replace(/[\s-]/g, '');
    if (!/^\d{13,19}$/.test(cleaned)) return false;

    let sum = 0;
    let shouldDouble = false;
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0;
  }

  /**
   * Redacts sensitive patterns in a single string.
   */
  public static redactString(text: string, rules: RedactorRules = {}): string {
    if (!text || typeof text !== 'string') return text;

    let result = text;

    // Private keys
    if (rules.maskPrivateKeys !== false) {
      result = result.replace(this.PRIVATE_KEY_REGEX, '[REDACTED_PRIVATE_KEY]');
    }

    // JWTs
    if (rules.maskJwt !== false) {
      result = result.replace(this.JWT_REGEX, '[REDACTED_JWT]');
    }

    // AWS Access Keys
    if (rules.maskApiKeys !== false) {
      result = result.replace(this.AWS_KEY_REGEX, '[REDACTED_AWS_KEY]');
      result = result.replace(this.GITHUB_TOKEN_REGEX, '[REDACTED_GITHUB_TOKEN]');
      result = result.replace(this.BEARER_TOKEN_REGEX, 'Bearer [REDACTED_TOKEN]');
    }

    // Connection strings
    if (rules.maskUris !== false) {
      result = result.replace(this.URI_REGEX, '[REDACTED_URI]');
    }

    // Emails
    if (rules.maskEmails !== false) {
      result = result.replace(this.EMAIL_REGEX, '[REDACTED_EMAIL]');
    }

    // Credit Cards with Luhn check
    if (rules.maskCards !== false) {
      result = result.replace(this.CARD_REGEX, (match) => {
        const digitsOnly = match.replace(/[\s-]/g, '');
        if (digitsOnly.length >= 13 && digitsOnly.length <= 19 && this.isValidLuhn(match)) {
          return '[REDACTED_CARD]';
        }
        return match;
      });
    }

    // Script injection
    if (rules.maskScripts !== false) {
      result = result.replace(this.SCRIPT_TAG_REGEX, '[REDACTED_SCRIPT]');
    }

    return result;
  }

  /**
   * Recursively traverses and redacts sensitive data from objects, arrays, and nested fields.
   */
  public static redactObject<T = unknown>(obj: T, rules: RedactorRules = {}): T {
    if (obj === null || obj === undefined) return obj;

    if (typeof obj === 'string') {
      return this.redactString(obj, rules) as unknown as T;
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.redactObject(item, rules)) as unknown as T;
    }

    if (typeof obj === 'object') {
      const sanitized: Record<string, unknown> = {};
      const sensitiveKeySubstrings = ['password', 'secret', 'token', 'apikey', 'api_key', 'private_key', 'authorization', 'cookie'];

      for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
        const lowerKey = key.toLowerCase();
        const isDirectSensitiveKey = sensitiveKeySubstrings.some((sub) => lowerKey.includes(sub));

        if (isDirectSensitiveKey && typeof val === 'string') {
          sanitized[key] = '[REDACTED]';
        } else if (typeof val === 'string') {
          sanitized[key] = this.redactString(val, rules);
        } else if (typeof val === 'object' && val !== null) {
          sanitized[key] = this.redactObject(val, rules);
        } else {
          sanitized[key] = val;
        }
      }
      return sanitized as unknown as T;
    }

    return obj;
  }
}
