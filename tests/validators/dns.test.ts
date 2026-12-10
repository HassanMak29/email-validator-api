import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { lookupDns } from "../../src/validators/dns.js";
import type { DnsJsonResponse } from "../../src/types.js";

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Build a minimal successful DoH JSON response.
 */
function dohResponse(answers: DnsJsonResponse["Answer"]): DnsJsonResponse {
  return { Status: 0, Answer: answers };
}

/**
 * A NXDOMAIN-style response (no answers).
 */
const NXDOMAIN: DnsJsonResponse = { Status: 3, Answer: undefined };

/**
 * A NOERROR response with no answer section — domain exists but record type absent.
 */
const NOERROR_EMPTY: DnsJsonResponse = { Status: 0, Answer: [] };

/**
 * Build a fetch mock that explicitly routes MX / SPF-TXT / DMARC-TXT queries.
 *
 * Routing order (checked in priority):
 *  1. URL name contains "_dmarc"  → opts.dmarc
 *  2. URL query contains "type=MX" → opts.mx
 *  3. Anything else (TXT)          → opts.spf
 *
 * This avoids the key-order ambiguity of a generic map, since the DMARC URL
 * (?name=_dmarc.example.com&type=TXT) contains both "_dmarc" and "TXT".
 */
function fakeFetch(opts: {
  mx?: DnsJsonResponse;
  spf?: DnsJsonResponse;
  dmarc?: DnsJsonResponse;
  fail?: boolean;
}) {
  return vi.fn(async (url: string | Request | URL) => {
    if (opts.fail) throw new Error("Network error");
    const urlStr = typeof url === "string" ? url : url.toString();
    let body: DnsJsonResponse;
    if (urlStr.includes("_dmarc")) {
      body = opts.dmarc ?? NXDOMAIN;
    } else if (urlStr.includes("type=MX")) {
      body = opts.mx ?? NXDOMAIN;
    } else {
      body = opts.spf ?? NOERROR_EMPTY;
    }
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/dns-json" },
    });
  });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.stubGlobal("AbortSignal", {
    timeout: (_ms: number) => ({ reason: undefined }),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("lookupDns", () => {
  // ── MX records ───────────────────────────────────────────────────────────────
  describe("MX record parsing", () => {
    it("returns is_mx_valid=true when MX records exist", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: dohResponse([
            {
              name: "example.com",
              type: 15,
              TTL: 300,
              data: "10 mail.example.com.",
            },
          ]),
          spf: NOERROR_EMPTY,
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.is_mx_valid).toBe(true);
      expect(r.mx_records).toHaveLength(1);
      expect(r.mx_records[0].priority).toBe(10);
      expect(r.mx_records[0].exchange).toBe("mail.example.com");
    });

    it("strips trailing dot from MX exchange", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: dohResponse([
            {
              name: "example.com",
              type: 15,
              TTL: 300,
              data: "10 mail.example.com.",
            },
          ]),
          spf: NOERROR_EMPTY,
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.mx_records[0].exchange).not.toMatch(/\.$/);
      expect(r.mx_records[0].exchange).toBe("mail.example.com");
    });

    it("sorts multiple MX records by ascending priority", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: dohResponse([
            {
              name: "example.com",
              type: 15,
              TTL: 300,
              data: "20 alt.mail.example.com.",
            },
            {
              name: "example.com",
              type: 15,
              TTL: 300,
              data: "10 mail.example.com.",
            },
            {
              name: "example.com",
              type: 15,
              TTL: 300,
              data: "30 backup.example.com.",
            },
          ]),
          spf: NOERROR_EMPTY,
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.mx_records).toHaveLength(3);
      expect(r.mx_records[0].priority).toBe(10);
      expect(r.mx_records[1].priority).toBe(20);
      expect(r.mx_records[2].priority).toBe(30);
    });

    it("returns is_mx_valid=false for NXDOMAIN", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NXDOMAIN,
          spf: NOERROR_EMPTY,
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("nonexistent.example");
      expect(r.is_mx_valid).toBe(false);
      expect(r.mx_records).toHaveLength(0);
    });

    it("returns is_mx_valid=false when answer has no type-15 records", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: dohResponse([
            { name: "example.com", type: 1, TTL: 300, data: "1.2.3.4" },
          ]), // type A, not MX
          spf: NOERROR_EMPTY,
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.is_mx_valid).toBe(false);
    });
  });

  // ── SPF detection ─────────────────────────────────────────────────────────────
  describe("SPF detection", () => {
    it("detects has_spf=true when v=spf1 TXT record exists", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: dohResponse([
            {
              name: "example.com",
              type: 16,
              TTL: 300,
              data: '"v=spf1 include:_spf.google.com ~all"',
            },
          ]),
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_spf).toBe(true);
    });

    it("detects SPF when data starts with v=spf1 without quotes", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: dohResponse([
            {
              name: "example.com",
              type: 16,
              TTL: 300,
              data: "v=spf1 a mx ~all",
            },
          ]),
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_spf).toBe(true);
    });

    it("ignores non-SPF TXT records", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: dohResponse([
            {
              name: "example.com",
              type: 16,
              TTL: 300,
              data: '"google-site-verification=abc123"',
            },
          ]),
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_spf).toBe(false);
    });

    it("has_spf=false when TXT query returns NXDOMAIN", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: NXDOMAIN,
          dmarc: NOERROR_EMPTY,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_spf).toBe(false);
    });
  });

  // ── DMARC detection ───────────────────────────────────────────────────────────
  describe("DMARC detection", () => {
    it("detects has_dmarc=true when v=DMARC1 record exists at _dmarc.<domain>", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: NOERROR_EMPTY,
          dmarc: dohResponse([
            {
              name: "_dmarc.example.com",
              type: 16,
              TTL: 300,
              data: '"v=DMARC1; p=reject; rua=mailto:dmarc@example.com"',
            },
          ]),
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_dmarc).toBe(true);
    });

    it("has_dmarc=false when DMARC record is absent", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: NOERROR_EMPTY,
          dmarc: NXDOMAIN,
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_dmarc).toBe(false);
    });

    it("ignores non-DMARC TXT records at _dmarc subdomain", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: NOERROR_EMPTY,
          spf: NOERROR_EMPTY,
          dmarc: dohResponse([
            {
              name: "_dmarc.example.com",
              type: 16,
              TTL: 300,
              data: '"something-else=value"',
            },
          ]),
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.has_dmarc).toBe(false);
    });
  });

  // ── Network error resilience ──────────────────────────────────────────────────
  describe("network error handling", () => {
    it("returns empty result when fetch throws (all queries fail)", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockRejectedValue(new Error("Network error")),
      );
      const r = await lookupDns("unreachable.com");
      expect(r.is_mx_valid).toBe(false);
      expect(r.mx_records).toHaveLength(0);
      expect(r.has_spf).toBe(false);
      expect(r.has_dmarc).toBe(false);
    });

    it("returns default-false values when fetch returns non-200", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response("Error", { status: 503 })),
      );
      const r = await lookupDns("example.com");
      expect(r.is_mx_valid).toBe(false);
      expect(r.has_spf).toBe(false);
      expect(r.has_dmarc).toBe(false);
    });
  });

  // ── Full happy-path: all signals present ─────────────────────────────────────
  describe("full happy-path", () => {
    it("returns all signals for a well-configured domain", async () => {
      vi.stubGlobal(
        "fetch",
        fakeFetch({
          mx: dohResponse([
            {
              name: "example.com",
              type: 15,
              TTL: 300,
              data: "10 mail.example.com.",
            },
          ]),
          spf: dohResponse([
            {
              name: "example.com",
              type: 16,
              TTL: 300,
              data: '"v=spf1 include:_spf.google.com ~all"',
            },
          ]),
          dmarc: dohResponse([
            {
              name: "_dmarc.example.com",
              type: 16,
              TTL: 300,
              data: '"v=DMARC1; p=quarantine"',
            },
          ]),
        }),
      );

      const r = await lookupDns("example.com");
      expect(r.is_mx_valid).toBe(true);
      expect(r.mx_records).toHaveLength(1);
      expect(r.has_spf).toBe(true);
      expect(r.has_dmarc).toBe(true);
    });
  });

  // ── Return value shape ────────────────────────────────────────────────────────
  it("always returns all four expected keys", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const r = await lookupDns("example.com");
    expect(r).toHaveProperty("is_mx_valid");
    expect(r).toHaveProperty("mx_records");
    expect(r).toHaveProperty("has_spf");
    expect(r).toHaveProperty("has_dmarc");
  });
});
