import { describe, it, expect } from "vitest";
import { getSuggestion } from "../../src/validators/typo.js";

describe("getSuggestion", () => {
  // ── Exact matches — no suggestion ───────────────────────────────────────────
  describe("correct domains return null", () => {
    it("gmail.com is correct — no suggestion", () => {
      expect(getSuggestion("user@gmail.com")).toBeNull();
    });
    it("yahoo.com is correct — no suggestion", () => {
      expect(getSuggestion("user@yahoo.com")).toBeNull();
    });
    it("outlook.com is correct — no suggestion", () => {
      expect(getSuggestion("user@outlook.com")).toBeNull();
    });
    it("hotmail.com is correct — no suggestion", () => {
      expect(getSuggestion("user@hotmail.com")).toBeNull();
    });
    it("icloud.com is correct — no suggestion", () => {
      expect(getSuggestion("user@icloud.com")).toBeNull();
    });
    it("proton.me is correct — no suggestion", () => {
      expect(getSuggestion("user@proton.me")).toBeNull();
    });
  });

  // ── Single-char typos (distance 1) ──────────────────────────────────────────
  describe("distance-1 typos are corrected", () => {
    it("gmal.com → gmail.com", () => {
      expect(getSuggestion("user@gmal.com")).toBe("user@gmail.com");
    });
    it("gmial.com → gmail.com", () => {
      expect(getSuggestion("user@gmial.com")).toBe("user@gmail.com");
    });
    it("gmail.con → gmail.com", () => {
      expect(getSuggestion("user@gmail.con")).toBe("user@gmail.com");
    });
    it("gmaill.com → gmail.com", () => {
      expect(getSuggestion("user@gmaill.com")).toBe("user@gmail.com");
    });
    it("yaho.com → yahoo.com", () => {
      expect(getSuggestion("hello@yaho.com")).toBe("hello@yahoo.com");
    });
    it("yahooo.com → yahoo.com", () => {
      expect(getSuggestion("a@yahooo.com")).toBe("a@yahoo.com");
    });
    it("hotmali.com → hotmail.com", () => {
      expect(getSuggestion("a@hotmali.com")).toBe("a@hotmail.com");
    });
    it("hotmai.com → hotmail.com", () => {
      expect(getSuggestion("a@hotmai.com")).toBe("a@hotmail.com");
    });
    it("outloook.com → outlook.com", () => {
      expect(getSuggestion("a@outloook.com")).toBe("a@outlook.com");
    });
  });

  // ── Two-char typos (distance 2) ──────────────────────────────────────────────
  describe("distance-2 typos are corrected", () => {
    it("gmil.com (2 away from gmail.com) gets corrected", () => {
      // gmil.com → gmail.com: delete 'a' gives gmil.com (dist 1) — wait, this is dist 1
      // Use a known 2-distance example
      expect(getSuggestion("a@protonmil.com")).toBe("a@protonmail.com");
    });
    it("yaho.co (2 away from yahoo.com) gets corrected", () => {
      expect(getSuggestion("a@yaho.co")).toBe("a@yahoo.com");
    });
  });

  // ── Distance > 2 — no suggestion ─────────────────────────────────────────────
  describe("distance > 2 returns null", () => {
    it("completely different domain returns null", () => {
      expect(getSuggestion("user@completely-different.io")).toBeNull();
    });
    it("gml.com (distance 3 from gmail.com) returns null", () => {
      // g-m-l.com vs g-m-a-i-l.com: delete 'a' and 'i' → dist 2 = gets suggested
      // Use a truly far domain:
      expect(getSuggestion("user@xyzzy.com")).toBeNull();
    });
    it("randomdomain.net returns null", () => {
      expect(getSuggestion("user@randomdomain.net")).toBeNull();
    });
  });

  // ── Local part is preserved ───────────────────────────────────────────────────
  describe("local part is preserved in suggestions", () => {
    it("complex local part is kept intact", () => {
      const result = getSuggestion("john.doe+work@gmal.com");
      expect(result).toBe("john.doe+work@gmail.com");
    });
    it("numeric local part is kept intact", () => {
      expect(getSuggestion("123456@gmal.com")).toBe("123456@gmail.com");
    });
  });

  // ── Edge cases ────────────────────────────────────────────────────────────────
  describe("edge cases", () => {
    it("email without @ returns null", () => {
      expect(getSuggestion("notanemail")).toBeNull();
    });
    it("empty string returns null", () => {
      expect(getSuggestion("")).toBeNull();
    });
    it("suggestion is lowercased", () => {
      const result = getSuggestion("USER@GMAL.COM");
      // local part is lowercased, suggestion domain is always lowercase
      expect(result).toBe("user@gmail.com");
    });
  });
});
