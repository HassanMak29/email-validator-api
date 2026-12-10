/**
 * Integration tests for the main Hono application routes.
 *
 * Strategy
 * ────────
 * - Import the default export's `fetch` handler directly.
 * - Use `app.request(url, init, env)` equivalently via the exported `fetch`.
 * - Mock `fetch` globally for DNS lookups so tests run offline & deterministically.
 * - Use `MockKV` for all KV operations.
 * - RAPIDAPI_PROXY_SECRET is left empty so the middleware passes all requests.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MockKV } from "./helpers/mockKv.js";
import type { EmailValidationResponse } from "../src/types.js";
import type { DnsJsonResponse } from "../src/types.js";

// ── DNS mock helpers ──────────────────────────────────────────────────────────

function dohResponse(answers: DnsJsonResponse["Answer"]): DnsJsonResponse {
  return { Status: 0, Answer: answers };
}

const NXDOMAIN: DnsJsonResponse = { Status: 3 };
const EMPTY: DnsJsonResponse = { Status: 0, Answer: [] };

const MX_ANSWER = dohResponse([
  { name: "example.com", type: 15, TTL: 300, data: "10 mail.example.com." },
]);
const SPF_ANSWER = dohResponse([
  {
    name: "example.com",
    type: 16,
    TTL: 300,
    data: '"v=spf1 include:_spf.google.com ~all"',
  },
]);
const DMARC_ANSWER = dohResponse([
  {
    name: "_dmarc.example.com",
    type: 16,
    TTL: 300,
    data: '"v=DMARC1; p=reject"',
  },
]);

/**
 * Build a fetch mock that routes DoH queries to canned responses.
 * Anything not matched returns NXDOMAIN.
 */
function buildFetch(opts: {
  mx?: DnsJsonResponse;
  spf?: DnsJsonResponse;
  dmarc?: DnsJsonResponse;
  fail?: boolean;
}) {
  if (opts.fail) {
    return vi.fn().mockRejectedValue(new Error("Network error"));
  }
  return vi.fn(async (url: string | Request | URL) => {
    const urlStr = typeof url === "string" ? url : url.toString();
    let body: DnsJsonResponse;
    if (urlStr.includes("_dmarc")) {
      body = opts.dmarc ?? NXDOMAIN;
    } else if (urlStr.includes("type=MX") || urlStr.includes("type=15")) {
      body = opts.mx ?? NXDOMAIN;
    } else {
      body = opts.spf ?? EMPTY;
    }
    return new Response(JSON.stringify(body), { status: 200 });
  });
}

// ── App import and env factory ────────────────────────────────────────────────

// Import app lazily after mocks are in place
let appFetch: (req: Request, env: unknown, ctx?: unknown) => Promise<Response>;
let kv: MockKV;

function makeEnv(kvInstance?: MockKV, secret = "") {
  return {
    EMAIL_CACHE: (kvInstance ?? kv).asKV(),
    RAPIDAPI_PROXY_SECRET: secret,
  };
}

async function GET(path: string, env?: ReturnType<typeof makeEnv>) {
  const req = new Request(`http://localhost${path}`);
  return appFetch(req, env ?? makeEnv());
}

// ── Setup ─────────────────────────────────────────────────────────────────────

beforeEach(async () => {
  kv = new MockKV();

  // Default fetch mock: full good DNS for "example.com"
  vi.stubGlobal(
    "fetch",
    buildFetch({ mx: MX_ANSWER, spf: SPF_ANSWER, dmarc: DMARC_ANSWER }),
  );
  vi.stubGlobal("AbortSignal", {
    timeout: (_ms: number) => ({ reason: undefined }),
  });

  // Import fresh module each time (vitest isolates modules between tests)
  const mod = await import("../src/index.js");
  appFetch = mod.default.fetch as typeof appFetch;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

// ── /health ───────────────────────────────────────────────────────────────────

describe("GET /health", () => {
  it("returns 200", async () => {
    const res = await GET("/health");
    expect(res.status).toBe(200);
  });

  it("remains public even when the RapidAPI proxy secret is configured", async () => {
    const res = await GET(
      "/health",
      makeEnv(undefined, "test-rapidapi-secret"),
    );
    expect(res.status).toBe(200);
  });

  it("returns status: ok", async () => {
    const res = await GET("/health");
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe("ok");
  });

  it("returns version string", async () => {
    const res = await GET("/health");
    const body = (await res.json()) as { version: string };
    expect(typeof body.version).toBe("string");
  });

  it("returns embedded_blocklist_size > 0", async () => {
    const res = await GET("/health");
    const body = (await res.json()) as { embedded_blocklist_size: number };
    expect(body.embedded_blocklist_size).toBeGreaterThan(0);
  });

  it("returns runtime field", async () => {
    const res = await GET("/health");
    const body = (await res.json()) as { runtime: string };
    expect(body.runtime).toContain("Cloudflare");
  });

  it("returns a valid ISO timestamp", async () => {
    const res = await GET("/health");
    const body = (await res.json()) as { timestamp: string };
    expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
  });
});

// ── /validate — input validation ──────────────────────────────────────────────

describe("GET /validate — input validation", () => {
  it("returns 400 when email query param is missing", async () => {
    const res = await GET("/validate");
    expect(res.status).toBe(400);
  });

  it("returns 400 when email is an empty string", async () => {
    const res = await GET("/validate?email=");
    expect(res.status).toBe(400);
  });

  it("returns 400 when email is whitespace only", async () => {
    const res = await GET("/validate?email=%20%20");
    expect(res.status).toBe(400);
  });

  it("400 body has error and message fields", async () => {
    const res = await GET("/validate");
    const body = (await res.json()) as { error: string; message: string };
    expect(body).toHaveProperty("error");
    expect(body).toHaveProperty("message");
  });
});

// ── /validate — syntax failures → 422 ────────────────────────────────────────

describe("GET /validate — format invalid (422)", () => {
  const cases = [
    "notanemail",
    "missing@",
    "@nodomain.com",
    "double@@domain.com",
    "user@domain", // no TLD
    "user@.domain.com", // leading dot in domain
    ".user@domain.com", // leading dot in local
  ];

  for (const email of cases) {
    it(`returns 422 for "${email}"`, async () => {
      const res = await GET(`/validate?email=${encodeURIComponent(email)}`);
      expect(res.status).toBe(422);
    });
  }

  it("422 body has is_format_valid=false", async () => {
    const res = await GET("/validate?email=notanemail");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_format_valid).toBe(false);
  });

  it("422 body has format_error string", async () => {
    const res = await GET("/validate?email=notanemail");
    const body = (await res.json()) as EmailValidationResponse;
    expect(typeof body.format_error).toBe("string");
    expect((body.format_error ?? "").length).toBeGreaterThan(0);
  });

  it("422 body has quality_score=0", async () => {
    const res = await GET("/validate?email=notanemail");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.quality_score).toBe(0);
  });

  it("422 DNS fields are all false/empty", async () => {
    const res = await GET("/validate?email=notanemail");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_mx_valid).toBe(false);
    expect(body.mx_records).toEqual([]);
    expect(body.has_spf).toBe(false);
    expect(body.has_dmarc).toBe(false);
  });

  it("format-invalid responses are NOT cached in KV", async () => {
    await GET("/validate?email=bad-email");
    expect(kv.has("email:bad-email")).toBe(false);
  });
});

// ── /validate — full valid email ──────────────────────────────────────────────

describe("GET /validate — valid business email", () => {
  it("returns 200", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    expect(res.status).toBe(200);
  });

  it("returns is_format_valid=true", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_format_valid).toBe(true);
  });

  it("returns is_mx_valid=true when MX record found", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_mx_valid).toBe(true);
  });

  it("returns is_valid=true (format valid + MX valid)", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_valid).toBe(true);
  });

  it("returns mx_records array with at least one entry", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.mx_records.length).toBeGreaterThan(0);
    expect(body.mx_records[0]).toHaveProperty("exchange");
    expect(body.mx_records[0]).toHaveProperty("priority");
  });

  it("returns has_spf=true", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.has_spf).toBe(true);
  });

  it("returns has_dmarc=true", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.has_dmarc).toBe(true);
  });

  it("email field is normalised to lowercase", async () => {
    const res = await GET("/validate?email=John.Doe@Example.COM");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.email).toBe("john.doe@example.com");
  });

  it("quality_score is a number between 0 and 1", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.quality_score).toBeGreaterThanOrEqual(0);
    expect(body.quality_score).toBeLessThanOrEqual(1);
  });

  it("cached=false on first request", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.cached).toBe(false);
  });

  it("response is cached in KV after first request", async () => {
    await GET("/validate?email=john.doe@example.com");
    expect(kv.has("email:john.doe@example.com")).toBe(true);
  });
});

// ── /validate — KV caching ────────────────────────────────────────────────────

describe("GET /validate — KV caching", () => {
  it("second identical request returns cached=true", async () => {
    await GET("/validate?email=cached@example.com"); // prime cache
    const res = await GET("/validate?email=cached@example.com"); // should hit cache
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.cached).toBe(true);
  });

  it("cached response still has all the correct fields", async () => {
    await GET("/validate?email=cached2@example.com");
    const res = await GET("/validate?email=cached2@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.email).toBe("cached2@example.com");
    expect(body).toHaveProperty("is_valid");
    expect(body).toHaveProperty("quality_score");
    expect(body).toHaveProperty("mx_records");
  });

  it("DNS fetch is only called once for cached email (KV hit skips DNS)", async () => {
    const mockFetch = buildFetch({
      mx: MX_ANSWER,
      spf: SPF_ANSWER,
      dmarc: DMARC_ANSWER,
    });
    vi.stubGlobal("fetch", mockFetch);
    await GET("/validate?email=once@example.com");
    const callCountAfterFirst = mockFetch.mock.calls.length;
    await GET("/validate?email=once@example.com");
    // No additional fetch calls after cache hit
    expect(mockFetch.mock.calls.length).toBe(callCountAfterFirst);
  });

  it("domain-level DNS cache is reused for different addresses on same domain", async () => {
    const mockFetch = buildFetch({
      mx: MX_ANSWER,
      spf: SPF_ANSWER,
      dmarc: DMARC_ANSWER,
    });
    vi.stubGlobal("fetch", mockFetch);
    await GET("/validate?email=alice@example.com");
    const callsAfterFirst = mockFetch.mock.calls.length;
    await GET("/validate?email=bob@example.com");
    // DNS was cached per domain — DNS should not be re-queried
    expect(mockFetch.mock.calls.length).toBe(callsAfterFirst);
  });
});

// ── /validate — disposable email ─────────────────────────────────────────────

describe("GET /validate — disposable email", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      buildFetch({ mx: MX_ANSWER, spf: SPF_ANSWER, dmarc: DMARC_ANSWER }),
    );
  });

  it("detects mailinator.com as disposable", async () => {
    const res = await GET("/validate?email=user@mailinator.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_disposable).toBe(true);
  });

  it("detects guerrillamail.com as disposable", async () => {
    const res = await GET("/validate?email=abc@guerrillamail.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_disposable).toBe(true);
  });

  it("business domain is NOT disposable", async () => {
    const res = await GET("/validate?email=john@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_disposable).toBe(false);
  });

  it("disposable flag lowers quality_score", async () => {
    const disposableRes = await GET("/validate?email=a@mailinator.com");
    const cleanRes = await GET("/validate?email=a@example.com");
    const disposable = (await disposableRes.json()) as EmailValidationResponse;
    const clean = (await cleanRes.json()) as EmailValidationResponse;
    expect(disposable.quality_score).toBeLessThan(clean.quality_score);
  });
});

// ── /validate — role accounts ─────────────────────────────────────────────────

describe("GET /validate — role accounts", () => {
  it("detects admin@ as a role account", async () => {
    const res = await GET("/validate?email=admin@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_role_account).toBe(true);
  });

  it("detects info@ as a role account", async () => {
    const res = await GET("/validate?email=info@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_role_account).toBe(true);
  });

  it("detects noreply@ as a role account", async () => {
    const res = await GET("/validate?email=noreply@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_role_account).toBe(true);
  });

  it("personal email is NOT a role account", async () => {
    const res = await GET("/validate?email=john.doe@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_role_account).toBe(false);
  });
});

// ── /validate — free providers ────────────────────────────────────────────────

describe("GET /validate — free email providers", () => {
  it("detects gmail.com as free email", async () => {
    const res = await GET("/validate?email=user@gmail.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_free_email).toBe(true);
    expect(body.provider_name).toBe("Google");
  });

  it("detects yahoo.com as free email", async () => {
    const res = await GET("/validate?email=user@yahoo.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_free_email).toBe(true);
    expect(body.provider_name).toBe("Yahoo");
  });

  it("detects hotmail.com as free email (Microsoft)", async () => {
    const res = await GET("/validate?email=user@hotmail.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_free_email).toBe(true);
    expect(body.provider_name).toBe("Microsoft");
  });

  it("business domain is NOT free email", async () => {
    const res = await GET("/validate?email=user@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_free_email).toBe(false);
    expect(body.provider_name).toBeNull();
  });
});

// ── /validate — typo suggestions ─────────────────────────────────────────────

describe("GET /validate — typo suggestions", () => {
  beforeEach(() => {
    // Typo'd domains typically don't have MX records
    vi.stubGlobal(
      "fetch",
      buildFetch({ mx: NXDOMAIN, spf: EMPTY, dmarc: NXDOMAIN }),
    );
  });

  it("suggests correction for gmal.com → gmail.com", async () => {
    const res = await GET("/validate?email=user@gmal.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.autocorrect_suggestion).toBe("user@gmail.com");
  });

  it("returns null suggestion for correct domain", async () => {
    vi.stubGlobal(
      "fetch",
      buildFetch({ mx: MX_ANSWER, spf: SPF_ANSWER, dmarc: DMARC_ANSWER }),
    );
    const res = await GET("/validate?email=user@gmail.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.autocorrect_suggestion).toBeNull();
  });

  it("suggestion uses the correct local part", async () => {
    // encodeURIComponent so '+' travels as %2B and is not decoded as a space
    const res = await GET(
      `/validate?email=${encodeURIComponent("first.last+tag@gmal.com")}`,
    );
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.autocorrect_suggestion).toBe("first.last+tag@gmail.com");
  });
});

// ── /validate — DNS failures ──────────────────────────────────────────────────

describe("GET /validate — DNS lookup failures", () => {
  it("returns is_mx_valid=false when DNS network fails", async () => {
    vi.stubGlobal("fetch", buildFetch({ fail: true }));
    const res = await GET("/validate?email=user@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_mx_valid).toBe(false);
    expect(body.has_spf).toBe(false);
    expect(body.has_dmarc).toBe(false);
  });

  it("returns is_valid=false when domain has no MX", async () => {
    vi.stubGlobal(
      "fetch",
      buildFetch({ mx: NXDOMAIN, spf: EMPTY, dmarc: NXDOMAIN }),
    );
    const res = await GET("/validate?email=user@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.is_valid).toBe(false);
    expect(body.is_format_valid).toBe(true); // syntax still valid
  });
});

// ── /validate — response shape ────────────────────────────────────────────────

describe("GET /validate — response shape", () => {
  it("always returns all required fields", async () => {
    const res = await GET("/validate?email=user@example.com");
    const body = (await res.json()) as EmailValidationResponse;

    const required = [
      "email",
      "is_valid",
      "is_format_valid",
      "is_disposable",
      "is_role_account",
      "is_free_email",
      "provider_name",
      "is_mx_valid",
      "mx_records",
      "has_spf",
      "has_dmarc",
      "quality_score",
      "autocorrect_suggestion",
      "cached",
    ];
    for (const field of required) {
      expect(body, `Missing field: ${field}`).toHaveProperty(field);
    }
  });

  it("mx_records is always an array", async () => {
    const res = await GET("/validate?email=user@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(Array.isArray(body.mx_records)).toBe(true);
  });

  it("quality_score is between 0 and 1", async () => {
    const res = await GET("/validate?email=user@example.com");
    const body = (await res.json()) as EmailValidationResponse;
    expect(body.quality_score).toBeGreaterThanOrEqual(0);
    expect(body.quality_score).toBeLessThanOrEqual(1);
  });

  it("Content-Type is application/json", async () => {
    const res = await GET("/validate?email=user@example.com");
    expect(res.headers.get("Content-Type")).toContain("application/json");
  });
});

// ── 404 ───────────────────────────────────────────────────────────────────────

describe("unknown routes", () => {
  it("returns 404 for GET /unknown", async () => {
    const req = new Request("http://localhost/unknown");
    const res = await appFetch(req, makeEnv());
    expect(res.status).toBe(404);
  });

  it("404 body has error field", async () => {
    const req = new Request("http://localhost/unknown");
    const res = await appFetch(req, makeEnv());
    const body = (await res.json()) as { error: string };
    expect(body).toHaveProperty("error");
  });
});

// ── GET / — testing UI ────────────────────────────────────────────────────────

describe("GET / — testing UI", () => {
  it("returns 200", async () => {
    const res = await GET("/");
    expect(res.status).toBe(200);
  });

  it("returns Content-Type: text/html", async () => {
    const res = await GET("/");
    expect(res.headers.get("Content-Type")).toContain("text/html");
  });

  it("body is a complete HTML document", async () => {
    const res = await GET("/");
    const text = await res.text();
    expect(text.trim().toLowerCase()).toMatch(/^<!doctype html>/);
    expect(text).toContain("</html>");
  });

  it("body contains the email input and validate button", async () => {
    const res = await GET("/");
    const text = await res.text();
    expect(text).toContain('id="email-input"');
    expect(text).toContain('id="validate-btn"');
  });

  it("body embeds the proxy secret from env (empty string in test env)", async () => {
    const res = await GET("/");
    const text = await res.text();
    expect(text).toContain("var PROXY_SECRET = '';");
  });

  it("body embeds the proxy secret when env has a non-empty secret", async () => {
    const customEnv = {
      EMAIL_CACHE: kv.asKV(),
      RAPIDAPI_PROXY_SECRET: "integration-test-secret",
    };
    const req = new Request("http://localhost/");
    const res = await appFetch(req, customEnv);
    const text = await res.text();
    expect(text).toContain("var PROXY_SECRET = 'integration-test-secret';");
  });

  it("is accessible without an X-RapidAPI-Proxy-Secret header even when secret is configured", async () => {
    // Simulate a production env where the proxy secret is set.
    // GET / must bypass the auth middleware and return 200.
    const customEnv = {
      EMAIL_CACHE: kv.asKV(),
      RAPIDAPI_PROXY_SECRET: "real-secret-value",
    };
    const req = new Request("http://localhost/");
    const res = await appFetch(req, customEnv);
    expect(res.status).toBe(200);
  });

  it("does not return JSON", async () => {
    const res = await GET("/");
    expect(res.headers.get("Content-Type")).not.toContain("application/json");
  });
});
