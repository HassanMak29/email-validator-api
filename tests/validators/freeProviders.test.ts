import { describe, it, expect } from "vitest";
import { isFreeProvider } from "../../src/validators/freeProviders.js";
import { FREE_PROVIDERS } from "../../src/data/freeProviders.js";

describe("isFreeProvider", () => {
  // ── Well-known free providers ─────────────────────────────────────────────────
  describe("known free providers return is_free=true", () => {
    const cases: [string, string][] = [
      ["gmail.com", "Google"],
      ["googlemail.com", "Google"],
      ["yahoo.com", "Yahoo"],
      ["ymail.com", "Yahoo"],
      ["outlook.com", "Microsoft"],
      ["hotmail.com", "Microsoft"],
      ["live.com", "Microsoft"],
      ["msn.com", "Microsoft"],
      ["icloud.com", "Apple"],
      ["me.com", "Apple"],
      ["mac.com", "Apple"],
      ["aol.com", "AOL"],
      ["protonmail.com", "Proton"],
      ["proton.me", "Proton"],
      ["pm.me", "Proton"],
      ["tutanota.com", "Tutanota"],
      ["zoho.com", "Zoho"],
      ["gmx.com", "GMX"],
      ["fastmail.com", "Fastmail"],
      ["yandex.com", "Yandex"],
      ["mail.ru", "Mail.ru"],
      ["qq.com", "Tencent QQ"],
      ["163.com", "NetEase"],
    ];

    for (const [domain, expectedProvider] of cases) {
      it(`${domain} → is_free=true, provider_name="${expectedProvider}"`, () => {
        const result = isFreeProvider(domain);
        expect(result.is_free).toBe(true);
        expect(result.provider_name).toBe(expectedProvider);
      });
    }
  });

  // ── Business / custom domains ─────────────────────────────────────────────────
  describe("business domains return is_free=false", () => {
    const businessDomains = [
      "company.com",
      "mycompany.io",
      "example.org",
      "enterprise.co.uk",
      "startup.tech",
      "corp.net",
    ];

    for (const domain of businessDomains) {
      it(`${domain} → is_free=false, provider_name=null`, () => {
        const result = isFreeProvider(domain);
        expect(result.is_free).toBe(false);
        expect(result.provider_name).toBeNull();
      });
    }
  });

  // ── Edge cases ────────────────────────────────────────────────────────────────
  it("empty string returns is_free=false", () => {
    const result = isFreeProvider("");
    expect(result.is_free).toBe(false);
    expect(result.provider_name).toBeNull();
  });
  it("unknown TLD variant of gmail (gmail.org) returns false", () => {
    const result = isFreeProvider("gmail.org");
    expect(result.is_free).toBe(false);
  });

  // ── Completeness — every domain in FREE_PROVIDERS is detected ─────────────────
  it("all domains in FREE_PROVIDERS map are detected", () => {
    for (const [domain, name] of FREE_PROVIDERS) {
      const result = isFreeProvider(domain);
      expect(result.is_free, `"${domain}" was not detected as free`).toBe(true);
      expect(result.provider_name).toBe(name);
    }
  });

  // ── Return shape ──────────────────────────────────────────────────────────────
  it("result always has is_free and provider_name keys", () => {
    const r = isFreeProvider("example.com");
    expect(r).toHaveProperty("is_free");
    expect(r).toHaveProperty("provider_name");
  });
  it("provider_name is null (not undefined) for non-free domains", () => {
    expect(isFreeProvider("business.com").provider_name).toBeNull();
  });
  it("provider_name is a string for free domains", () => {
    expect(typeof isFreeProvider("gmail.com").provider_name).toBe("string");
  });
});
