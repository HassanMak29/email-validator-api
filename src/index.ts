import { Hono } from "hono";
import type { Env, EmailValidationResponse } from "./types.js";
import { rapidApiAuth } from "./middleware.js";
import { EMAIL_API_LOGO_SVG } from "./logo.js";
import { buildUI } from "./ui.js";
import { validateSyntax } from "./validators/syntax.js";
import { lookupDns } from "./validators/dns.js";
import { isDisposable } from "./validators/disposable.js";
import { isRoleAccount } from "./validators/role.js";
import { isFreeProvider } from "./validators/freeProviders.js";
import { getSuggestion } from "./validators/typo.js";
import { computeScore } from "./validators/score.js";
import { DISPOSABLE_DOMAINS } from "./data/disposableDomains.js";

// ── App ───────────────────────────────────────────────────────────────────────

const app = new Hono<{ Bindings: Env }>();

// ── Testing UI (no auth — served before the global auth middleware) ────────────

app.get("/", (c) => {
  const secret = c.env.RAPIDAPI_PROXY_SECRET ?? "";
  return c.html(buildUI(secret));
});

app.get("/logo.svg", (c) => {
  return c.body(EMAIL_API_LOGO_SVG, 200, {
    "Cache-Control": "public, max-age=86400",
    "Content-Type": "image/svg+xml; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
});

/**
 * GET /health
 *
 * Lightweight liveness check. Returns the API version, runtime, and the size
 * of the embedded disposable-domain blocklist.
 *
 * This route is intentionally public so monitors and listing checks can probe
 * the worker without going through RapidAPI.
 */
app.get("/health", (c) => {
  return c.json({
    status: "ok",
    version: "1.0.0",
    runtime: "Cloudflare Workers",
    embedded_blocklist_size: DISPOSABLE_DOMAINS.size,
    timestamp: new Date().toISOString(),
  });
});

// ── Global middleware ─────────────────────────────────────────────────────────

app.use("*", rapidApiAuth);

// ── Routes ────────────────────────────────────────────────────────────────────

/**
 * GET /validate?email=<address>
 *
 * Runs a full suite of checks on the given email address:
 *  - RFC 5321/5322 syntax validation
 *  - Disposable-domain detection
 *  - Role-account detection
 *  - Free-provider detection
 *  - DNS MX lookup
 *  - SPF & DMARC presence check
 *  - Typo / autocorrect suggestion
 *  - Quality score (0.0 – 1.0)
 *
 * Responses are cached in Cloudflare KV for 1 hour.
 * DNS results per domain are cached in KV for 6 hours.
 */
app.get("/validate", async (c) => {
  const rawEmail = c.req.query("email");

  if (!rawEmail || rawEmail.trim().length === 0) {
    return c.json(
      {
        error: "Bad Request",
        message: "The `email` query parameter is required.",
      },
      400,
    );
  }

  const email = rawEmail.trim().toLowerCase();
  const kv = c.env.EMAIL_CACHE;

  // ── 1. Check full-response cache ─────────────────────────────────────────────
  const emailCacheKey = `email:${email}`;
  const cached = (await kv.get(
    emailCacheKey,
    "json",
  )) as EmailValidationResponse | null;
  if (cached) {
    cached.cached = true;
    return c.json(cached);
  }

  // ── 2. Syntax check ──────────────────────────────────────────────────────────
  const syntaxResult = validateSyntax(email);
  if (!syntaxResult.valid) {
    const response: EmailValidationResponse = {
      email,
      is_valid: false,
      is_format_valid: false,
      // exactOptionalPropertyTypes: only include the key when the value is defined
      ...(syntaxResult.error !== undefined
        ? { format_error: syntaxResult.error }
        : {}),
      is_disposable: false,
      is_role_account: false,
      is_free_email: false,
      provider_name: null,
      is_mx_valid: false,
      mx_records: [],
      has_spf: false,
      has_dmarc: false,
      quality_score: 0,
      autocorrect_suggestion: null,
      cached: false,
    };
    // Don't cache invalid-format results — too many variations.
    return c.json(response, 422);
  }

  // ── 3. Parse local-part and domain ───────────────────────────────────────────
  const atIndex = email.indexOf("@");
  const localPart = email.substring(0, atIndex);
  const domain = email.substring(atIndex + 1);

  // ── 4. Check DNS cache (domain-level, shared across all addresses) ────────────
  const dnsCacheKey = `dns:${domain}`;
  let dnsResult = (await kv.get(dnsCacheKey, "json")) as Awaited<
    ReturnType<typeof lookupDns>
  > | null;
  if (!dnsResult) {
    dnsResult = await lookupDns(domain);
    // Cache DNS result for 6 hours — TTL matches typical DNS record TTLs.
    await kv.put(dnsCacheKey, JSON.stringify(dnsResult), {
      expirationTtl: 6 * 3600,
    });
  }

  // ── 5. Run remaining checks in parallel ──────────────────────────────────────
  const [disposableResult, typoResult] = await Promise.all([
    isDisposable(domain, kv),
    Promise.resolve(getSuggestion(email)), // sync fn — wrapped for consistent API
  ]);

  const roleResult = isRoleAccount(localPart);
  const freeResult = isFreeProvider(domain);

  // ── 6. Compute quality score ─────────────────────────────────────────────────
  const qualityScore = computeScore({
    is_format_valid: true,
    is_mx_valid: dnsResult.is_mx_valid,
    is_disposable: disposableResult,
    is_role_account: roleResult,
    is_free_email: freeResult.is_free,
    has_spf: dnsResult.has_spf,
    has_dmarc: dnsResult.has_dmarc,
  });

  // ── 7. Build response ─────────────────────────────────────────────────────────
  const response: EmailValidationResponse = {
    email,
    is_valid: dnsResult.is_mx_valid, // format already valid at this point
    is_format_valid: true,
    is_disposable: disposableResult,
    is_role_account: roleResult,
    is_free_email: freeResult.is_free,
    provider_name: freeResult.provider_name,
    is_mx_valid: dnsResult.is_mx_valid,
    mx_records: dnsResult.mx_records,
    has_spf: dnsResult.has_spf,
    has_dmarc: dnsResult.has_dmarc,
    quality_score: qualityScore,
    autocorrect_suggestion: typoResult,
    cached: false,
  };

  // Cache the full response for 1 hour.
  await kv.put(emailCacheKey, JSON.stringify(response), {
    expirationTtl: 3600,
  });

  return c.json(response);
});

// ── Error handlers ────────────────────────────────────────────────────────────

app.notFound((c) => {
  return c.json(
    {
      error: "Not Found",
      message: "Unknown endpoint. Use GET /validate?email=...",
    },
    404,
  );
});

app.onError((err, c) => {
  console.error("[email-validator-api] Unhandled error:", err);
  return c.json(
    {
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    },
    500,
  );
});

// ── Exports ───────────────────────────────────────────────────────────────────

export default {
  /**
   * Handles all incoming HTTP requests — forwarded to the Hono app.
   */
  fetch: app.fetch,

  /**
   * Cron trigger handler (runs on the schedule configured in wrangler.toml).
   *
   * Fetches the latest disposable-email blocklist from the community-maintained
   * GitHub repo and writes any domains NOT already in the embedded Set as
   * individual KV entries (`disposable:<domain>` → `"1"`).
   *
   * This keeps the KV write count low by only persisting the delta.
   * On the free KV tier (1 000 writes/day), a cron run will handle up to
   * 1 000 new domains per execution.  Enable only when on a paid plan or once
   * the blocklist delta is small enough.
   */
  async scheduled(
    _event: ScheduledController,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<void> {
    ctx.waitUntil(updateDisposableList(env));
  },
} satisfies ExportedHandler<Env>;

// ── Cron helper ───────────────────────────────────────────────────────────────

async function updateDisposableList(env: Env): Promise<void> {
  const url =
    "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";

  let text: string;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) {
      console.error(`[cron] Failed to fetch blocklist: HTTP ${res.status}`);
      return;
    }
    text = await res.text();
  } catch (err) {
    console.error("[cron] Network error fetching blocklist:", err);
    return;
  }

  const domains = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));

  // Only write domains that aren't already in the embedded bundle.
  const newDomains = domains.filter((d) => !DISPOSABLE_DOMAINS.has(d));

  console.log(
    `[cron] Blocklist has ${domains.length} entries; writing ${newDomains.length} new domains to KV.`,
  );

  // Write in batches of 25 to avoid exceeding the KV write rate.
  const TTL = 8 * 24 * 3600; // 8 days
  for (let i = 0; i < newDomains.length; i += 25) {
    const batch = newDomains.slice(i, i + 25);
    await Promise.all(
      batch.map((d) =>
        env.EMAIL_CACHE.put(`disposable:${d}`, "1", { expirationTtl: TTL }),
      ),
    );
  }
}
