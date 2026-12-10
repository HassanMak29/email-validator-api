/**
 * In-memory KVNamespace implementation used in tests.
 *
 * Implements the subset of the KVNamespace interface that the API actually
 * calls: `get`, `put`, and `delete`.  Type-cast as `KVNamespace` so that it
 * satisfies the `Env` binding type without needing the full CF Workers runtime.
 */
export class MockKV {
  private store = new Map<string, { value: string; expiresAt?: number }>();

  /** Simulate KVNamespace.get — returns null when key is absent or expired. */
  async get(
    key: string,
    type?: string,
  ): Promise<string | Record<string, unknown> | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== undefined && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    if (type === "json") {
      return JSON.parse(entry.value) as Record<string, unknown>;
    }
    return entry.value;
  }

  /** Simulate KVNamespace.put */
  async put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void> {
    const expiresAt =
      options?.expirationTtl !== undefined
        ? Date.now() + options.expirationTtl * 1000
        : undefined;
    this.store.set(key, { value, expiresAt });
  }

  /** Simulate KVNamespace.delete */
  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  /** Expose raw store for test assertions. */
  has(key: string): boolean {
    return this.store.has(key);
  }

  /** Convenience: pre-seed a key without TTL. */
  seed(key: string, value: string): void {
    this.store.set(key, { value });
  }

  /** Reset for use between tests. */
  clear(): void {
    this.store.clear();
  }

  /** Cast to KVNamespace for passing into Env objects. */
  asKV(): KVNamespace {
    return this as unknown as KVNamespace;
  }
}

/**
 * Build a minimal Cloudflare Worker Env object suitable for tests.
 * Pass an optional pre-existing MockKV; otherwise a fresh one is created.
 */
export function makeEnv(kv?: MockKV): {
  EMAIL_CACHE: KVNamespace;
  RAPIDAPI_PROXY_SECRET: string;
} {
  const store = kv ?? new MockKV();
  return {
    EMAIL_CACHE: store.asKV(),
    RAPIDAPI_PROXY_SECRET: "",
  };
}
