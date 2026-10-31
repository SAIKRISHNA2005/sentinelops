/**
 * SentinelOps Client Session & Local Storage Manager
 * Traceability: Spec §24.2, §25.3, Task 4 (Session Isolation)
 * Author: Shylesh Kumar (Frontend & Product Lead)
 *
 * Enforces client-side storage isolation:
 * 1. Strictly namespaced storage keys prefixed with `sentinelops_`.
 * 2. Zero raw secrets or auth tokens persisted in browser storage.
 * 3. Scoped session reset capability for demo walkthroughs.
 */

export const ALLOWED_SESSION_KEYS = [
  'sentinelops_auth_role',
  'sentinelops_active_tab',
  'sentinelops_telemetry_window',
  'sentinelops_demo_profile',
  'sentinelops_last_scenario',
] as const;

export type SessionKey = (typeof ALLOWED_SESSION_KEYS)[number];

export class SessionManager {
  private inMemoryStore: Map<string, string> = new Map();
  private storage?: Storage;

  constructor(storage?: Storage) {
    this.storage = storage;
  }

  private getStore(): Storage | null {
    if (this.storage) return this.storage;
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    return null;
  }

  public get(key: SessionKey): string | null {
    const store = this.getStore();
    if (store) {
      try {
        return store.getItem(key);
      } catch {
        return this.inMemoryStore.get(key) || null;
      }
    }
    return this.inMemoryStore.get(key) || null;
  }

  public set(key: SessionKey, value: string): void {
    // Zero secret guarantee: reject any value matching sensitive patterns
    if (this.containsSensitiveData(value)) {
      throw new Error(`Security Violation: Attempted to store sensitive credential in client storage key "${key}"`);
    }

    const store = this.getStore();
    if (store) {
      try {
        store.setItem(key, value);
      } catch {
        this.inMemoryStore.set(key, value);
      }
    } else {
      this.inMemoryStore.set(key, value);
    }
  }

  public remove(key: SessionKey): void {
    const store = this.getStore();
    if (store) {
      try {
        store.removeItem(key);
      } catch {
        this.inMemoryStore.delete(key);
      }
    } else {
      this.inMemoryStore.delete(key);
    }
  }

  public clearAllDemoState(): void {
    for (const key of ALLOWED_SESSION_KEYS) {
      this.remove(key);
    }
    this.inMemoryStore.clear();
  }

  /**
   * Audits storage contents to verify no keys outside the allowlist or containing secrets exist
   */
  public auditStorageIntegrity(): { clean: boolean; violations: string[] } {
    const violations: string[] = [];
    const store = this.getStore();

    if (!store) {
      return { clean: true, violations: [] };
    }

    try {
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (!k) continue;

        if (k.startsWith('sentinelops_') && !ALLOWED_SESSION_KEYS.includes(k as SessionKey)) {
          violations.push(`Unregistered SentinelOps storage key: ${k}`);
        }

        const val = store.getItem(k) || '';
        if (this.containsSensitiveData(val)) {
          violations.push(`Sensitive data pattern detected in storage key "${k}"`);
        }
      }
    } catch {
      // In non-DOM or restricted environments, fallback is clean
    }

    return {
      clean: violations.length === 0,
      violations,
    };
  }

  private containsSensitiveData(val: string): boolean {
    const secretPatterns = [
      /ghp_[0-9a-zA-Z]{36}/,
      /AKIA[0-9A-Z]{16}/,
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
      /postgres:\/\/[^:]+:[^@]+@/,
    ];

    // Check for raw JWT pattern (three base64 segments)
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(val.trim())) {
      return true;
    }

    return secretPatterns.some((pattern) => pattern.test(val));
  }
}

export const globalSessionManager = new SessionManager();
