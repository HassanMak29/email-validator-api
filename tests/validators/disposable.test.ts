import { describe, it, expect, beforeEach } from "vitest";
import { isDisposable } from "../../src/validators/disposable.js";
import { DISPOSABLE_DOMAINS } from "../../src/data/disposableDomains.js";
import { MockKV } from "../helpers/mockKv.js";

let kv: MockKV;

beforeEach(() => {
  kv = new MockKV();
});

describe("isDisposable", () => {
  // ── Embedded Set — known disposable domains ───────────────────────────────────
  describe("embedded Set detection", () => {
    const topDisposable = [
      "mailinator.com",
      "guerrillamail.com",
      "yopmail.com",
      "tempmail.com",
      "10minutemail.com",
      "trashmail.com",
      "maildrop.cc",
      "temp-mail.org",
      "fakeinbox.com",
      "spamgourmet.com",
      "discard.email",
      "mohmal.com",
      "throwaway.email",
      "guerrillamail.net",
      "guerrillamail.org",
    ];

    for (const domain of topDisposable) {
      it(`detects "${domain}" as disposable (embedded Set)`, async () => {
        expect(await isDisposable(domain, kv.asKV())).toBe(true);
      });
    }
  });

  // ── Parent domain matching ─────────────────────────────────────────────────────
  describe("parent domain matching", () => {
    it("matches subdomain of a known disposable (subdomain.mailinator.com)", async () => {
      expect(await isDisposable("subdomain.mailinator.com", kv.asKV())).toBe(
        true,
      );
    });
    it("matches deep subdomain (a.b.guerrillamail.com)", async () => {
      expect(await isDisposable("a.b.guerrillamail.com", kv.asKV())).toBe(true);
    });
    it("does NOT match a legitimate domain using a disposable name as a label segment that is not the root", async () => {
      // "notmailinator.com" is NOT in the set — only "mailinator.com" is.
      // This should NOT match because "notmailinator.com" is a completely different domain.
      expect(await isDisposable("notmailinator.com", kv.asKV())).toBe(false);
    });
  });

  // ── KV fallback ───────────────────────────────────────────────────────────────
  describe("KV fallback for domains not in embedded Set", () => {
    it('returns true when domain is in KV with "1"', async () => {
      kv.seed("disposable:new-temp-service.com", "1");
      expect(await isDisposable("new-temp-service.com", kv.asKV())).toBe(true);
    });
    it("returns false when domain is not in KV and not in Set", async () => {
      expect(await isDisposable("legitimate-company.com", kv.asKV())).toBe(
        false,
      );
    });
    it("KV key format is correct (disposable:<domain>)", async () => {
      const domain = "some-new-disposable.io";
      kv.seed(`disposable:${domain}`, "1");
      expect(await isDisposable(domain, kv.asKV())).toBe(true);
    });
    it("incorrect KV key format does not match", async () => {
      const domain = "some-new-disposable.io";
      kv.seed(`temp:${domain}`, "1"); // wrong key prefix
      expect(await isDisposable(domain, kv.asKV())).toBe(false);
    });
  });

  // ── Clean / legitimate domains ─────────────────────────────────────────────────
  describe("legitimate domains return false", () => {
    const clean = [
      "gmail.com",
      "yahoo.com",
      "outlook.com",
      "company.com",
      "example.org",
      "mywork.io",
    ];

    for (const domain of clean) {
      it(`"${domain}" is NOT disposable`, async () => {
        expect(await isDisposable(domain, kv.asKV())).toBe(false);
      });
    }
  });

  // ── Completeness — spot check the embedded Set ─────────────────────────────────
  it("every domain in DISPOSABLE_DOMAINS Set is detected", async () => {
    // Test all entries — this is the most important correctness assertion
    for (const domain of DISPOSABLE_DOMAINS) {
      const result = await isDisposable(domain, kv.asKV());
      expect(
        result,
        `"${domain}" from DISPOSABLE_DOMAINS was not detected`,
      ).toBe(true);
    }
  });
});
