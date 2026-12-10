import { describe, it, expect } from "vitest";
import { validateSyntax } from "../../src/validators/syntax.js";

// ── helpers ───────────────────────────────────────────────────────────────────

function valid(email: string) {
  const r = validateSyntax(email);
  expect(
    r.valid,
    `Expected "${email}" to be VALID but got error: ${r.error}`,
  ).toBe(true);
  expect(r.error).toBeUndefined();
}

function invalid(email: string, expectedFragment?: string) {
  const r = validateSyntax(email);
  expect(r.valid, `Expected "${email}" to be INVALID but it was accepted`).toBe(
    false,
  );
  expect(r.error).toBeDefined();
  if (expectedFragment) {
    expect(r.error!.toLowerCase()).toContain(expectedFragment.toLowerCase());
  }
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe("validateSyntax", () => {
  // ── Valid cases ─────────────────────────────────────────────────────────────
  describe("valid emails", () => {
    it("accepts a typical address", () => valid("user@example.com"));
    it("accepts dots in local part", () => valid("first.last@example.com"));
    it("accepts plus-addressing", () => valid("user+filter@example.com"));
    it("accepts hyphens in domain", () => valid("user@my-domain.com"));
    it("accepts subdomains", () => valid("user@mail.example.com"));
    it("accepts multi-level subdomains", () => valid("user@a.b.c.example.com"));
    it("accepts uppercase chars (they are lowercased before validation)", () =>
      valid("User@Example.COM"));
    it("accepts numbers in local part", () => valid("user123@example.com"));
    it("accepts numbers in domain", () => valid("user@example123.com"));
    it("accepts all special lchars in local part", () =>
      valid("!#$%&'*+/=?^_`{|}~-@example.com"));
    it("accepts short TLD (2-char)", () => valid("user@example.io"));
    it("accepts long TLD", () => valid("user@example.museum"));
    it("accepts country TLD", () => valid("user@example.co.uk"));
    it("accepts a long valid multi-label email", () => {
      // local(64) + '@' + label1(63) + '.' + label2(63) + '.com' = 196 chars, all labels ≤63
      valid(
        "a".repeat(64) + "@" + "b".repeat(63) + "." + "c".repeat(63) + ".com",
      );
    });
    it("accepts hyphen in middle of domain label", () =>
      valid("user@my-mail.example.com"));
  });

  // ── Total length ────────────────────────────────────────────────────────────
  describe("total length check", () => {
    it("rejects email longer than 254 characters", () => {
      const email = "a".repeat(64) + "@" + "b".repeat(186) + ".com"; // 64+1+186+4 = 255
      invalid(email, "254");
    });
    it("accepts a 254-character email", () => {
      // local(64) + '@'(1) + label1(63) + '.'(1) + label2(63) + '.'(1) + label3(58) + '.'(1) + 'uk'(2) = 254
      const local = "a".repeat(64);
      const domain =
        "b".repeat(63) + "." + "c".repeat(63) + "." + "d".repeat(58) + ".uk";
      expect(local.length + 1 + domain.length).toBe(254); // sanity check
      valid(`${local}@${domain}`);
    });
  });

  // ── @ symbol ────────────────────────────────────────────────────────────────
  describe("@ symbol validation", () => {
    it("rejects missing @", () => invalid("userexample.com", "missing @"));
    it("rejects multiple @", () => invalid("user@@example.com", "multiple @"));
    it("rejects leading @", () =>
      invalid("@example.com", "local part is empty"));
    it("rejects trailing @", () => invalid("user@", "domain part is empty"));
  });

  // ── Local part ──────────────────────────────────────────────────────────────
  describe("local part validation", () => {
    it("rejects local part > 64 characters", () => {
      invalid("a".repeat(65) + "@example.com", "64");
    });
    it("accepts local part of exactly 64 characters", () => {
      valid("a".repeat(64) + "@example.com");
    });
    it("rejects leading dot in local part", () => {
      invalid(".user@example.com", "leading or trailing dot");
    });
    it("rejects trailing dot in local part", () => {
      invalid("user.@example.com", "leading or trailing dot");
    });
    it("rejects consecutive dots in local part", () => {
      invalid("us..er@example.com", "consecutive dots");
    });
    it("rejects space in local part", () => {
      invalid("us er@example.com", "invalid characters");
    });
    it("rejects @ in local part (caught as multiple @)", () => {
      invalid("us@er@example.com", "multiple @");
    });
    it("rejects backslash in local part", () => {
      invalid("us\\er@example.com", "invalid characters");
    });
    it("rejects comma in local part", () => {
      invalid("us,er@example.com", "invalid characters");
    });
  });

  // ── Domain ──────────────────────────────────────────────────────────────────
  describe("domain validation", () => {
    it("rejects domain > 255 characters", () => {
      // local(1) + @(1) + domain(256) = 258 → also trips total-length check;
      // use a domain just over 255 but total still ≤ 254 not possible (domain alone > 254)
      // Instead: 1@<256chars> — total > 254 → caught by total length first.
      // So test domain > 255 using valid short local:
      const longDomain =
        "a".repeat(63) +
        "." +
        "b".repeat(63) +
        "." +
        "c".repeat(63) +
        "." +
        "d".repeat(63) +
        ".co";
      // 63+1+63+1+63+1+63+1+2 = 258 chars domain — total = 1+1+258 = 260 → hits total length
      // Must test domain check in isolation? Not easy without bypassing total — total check fires first.
      // Document: domain-specific error only fires when total ≤ 254.
      // Use shorter but still >255 domain with short local:
      // It will be caught by total length first — that's fine, it's rejected.
      invalid("a@" + "b".repeat(253) + ".co", "254");
    });
    it("rejects domain with no dot", () => {
      invalid("user@localhost", "TLD");
    });
    it("rejects leading dot in domain", () => {
      invalid("user@.example.com", "leading or trailing dot");
    });
    it("rejects trailing dot in domain", () => {
      invalid("user@example.com.", "leading or trailing dot");
    });
    it("rejects consecutive dots in domain", () => {
      invalid("user@example..com", "consecutive dots");
    });
    it("rejects domain label starting with hyphen", () => {
      invalid("user@-example.com", "invalid");
    });
    it("rejects domain label ending with hyphen", () => {
      invalid("user@example-.com", "invalid");
    });
    it("rejects domain label > 63 characters", () => {
      invalid("user@" + "a".repeat(64) + ".com", "63 characters");
    });
    it("accepts domain label of exactly 63 characters", () => {
      valid("user@" + "a".repeat(63) + ".com");
    });
  });

  // ── TLD ─────────────────────────────────────────────────────────────────────
  describe("TLD validation", () => {
    it("rejects numeric-only TLD", () => {
      invalid("user@example.123", "TLD");
    });
    it("rejects single-character TLD", () => {
      invalid("user@example.c", "TLD");
    });
    it("rejects TLD with digits mixed in", () => {
      invalid("user@example.c0m", "TLD");
    });
    it("accepts 2-char TLD", () => {
      valid("user@example.io");
    });
    it("accepts 3-char TLD", () => {
      valid("user@example.com");
    });
  });

  // ── Return shape ─────────────────────────────────────────────────────────────
  describe("return value shape", () => {
    it("valid result has no error field", () => {
      const r = validateSyntax("user@example.com");
      expect(r.valid).toBe(true);
      expect(r.error).toBeUndefined();
    });
    it("invalid result has an error string", () => {
      const r = validateSyntax("notanemail");
      expect(r.valid).toBe(false);
      expect(typeof r.error).toBe("string");
      expect(r.error!.length).toBeGreaterThan(0);
    });
  });
});
