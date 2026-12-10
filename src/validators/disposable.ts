import { DISPOSABLE_DOMAINS } from "../data/disposableDomains.js";
import type { Env } from "../types.js";

/**
 * Returns true when the domain (or any of its parent domains) is on the
 * embedded disposable-email blocklist, or has been individually flagged in KV.
 *
 * KV key format:  `disposable:{domain}`  → value `"1"`
 *
 * The KV check is a single fast lookup used only on cache misses from the
 * embedded Set.  Individual domain keys can be written by a cron trigger or
 * manually via the Cloudflare dashboard.
 *
 * @param domain - The domain portion of the email, already lowercased.
 * @param kv     - The EMAIL_CACHE KV namespace from the Worker environment.
 */
export async function isDisposable(
  domain: string,
  kv: Env["EMAIL_CACHE"],
): Promise<boolean> {
  // ── 1. Fast path: check the embedded Set ────────────────────────────────────
  if (DISPOSABLE_DOMAINS.has(domain)) return true;

  // Also check parent domains so that
  //   mail.guerrillamail.com  →  matched via guerrillamail.com
  const parts = domain.split(".");
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join(".");
    if (DISPOSABLE_DOMAINS.has(parent)) return true;
  }

  // ── 2. Slow path: check KV for domains added outside the embedded list ───────
  const kvValue = await kv.get(`disposable:${domain}`);
  return kvValue !== null;
}
