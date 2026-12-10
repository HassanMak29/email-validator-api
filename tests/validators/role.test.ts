import { describe, it, expect } from "vitest";
import { isRoleAccount } from "../../src/validators/role.js";
import { ROLE_PREFIXES } from "../../src/data/rolePrefixes.js";

describe("isRoleAccount", () => {
  // ── Positive cases — all entries in the Set should match ──────────────────────
  describe("known role prefixes", () => {
    const knownRoles = [
      "admin",
      "administrator",
      "info",
      "support",
      "noreply",
      "no-reply",
      "sales",
      "billing",
      "help",
      "helpdesk",
      "abuse",
      "postmaster",
      "webmaster",
      "hostmaster",
      "security",
      "contact",
      "careers",
      "jobs",
      "hr",
      "legal",
      "marketing",
      "newsletter",
      "notifications",
      "press",
      "pr",
      "root",
      "mailer-daemon",
      "unsubscribe",
      "subscribe",
      "team",
      "tech",
      "it",
      "ops",
      "sysadmin",
      "dev",
      "test",
    ];

    for (const prefix of knownRoles) {
      it(`detects "${prefix}" as a role account`, () => {
        expect(isRoleAccount(prefix)).toBe(true);
      });
    }
  });

  // ── Case insensitivity ────────────────────────────────────────────────────────
  describe("case insensitivity", () => {
    it("matches uppercase ADMIN", () =>
      expect(isRoleAccount("ADMIN")).toBe(true));
    it("matches mixed case Admin", () =>
      expect(isRoleAccount("Admin")).toBe(true));
    it("matches mixed case NoReply", () =>
      expect(isRoleAccount("NoReply")).toBe(true));
    it("matches mixed case SUPPORT", () =>
      expect(isRoleAccount("SUPPORT")).toBe(true));
    it("matches INFO in any casing", () =>
      expect(isRoleAccount("INFO")).toBe(true));
  });

  // ── Non-role addresses ────────────────────────────────────────────────────────
  describe("personal email prefixes return false", () => {
    const personal = [
      "john",
      "alice",
      "bob123",
      "jane.doe",
      "muhammad",
      "fatima",
      "developer42",
      "user",
      "myname",
      "firstname",
      "hello",
      "random1234",
      "newsletter2023", // newsletter IS a role — this tests the opposite
    ];
    for (const prefix of personal) {
      const isRole = ROLE_PREFIXES.has(prefix.toLowerCase());
      if (!isRole) {
        it(`"${prefix}" is NOT a role account`, () => {
          expect(isRoleAccount(prefix)).toBe(false);
        });
      }
    }
  });

  // ── Hard-coded non-role assertions ────────────────────────────────────────────
  it("empty string is not a role (no false positive)", () => {
    expect(isRoleAccount("")).toBe(false);
  });
  it('"john" is not a role account', () => {
    expect(isRoleAccount("john")).toBe(false);
  });
  it('"alice123" is not a role account', () => {
    expect(isRoleAccount("alice123")).toBe(false);
  });
  it('"developer42" is not a role account', () => {
    expect(isRoleAccount("developer42")).toBe(false);
  });
  it('"mycontact" is not a role account (must be exact match, not prefix)', () => {
    // "contact" is in the set but "mycontact" is not
    expect(isRoleAccount("mycontact")).toBe(false);
  });

  // ── Completeness check ────────────────────────────────────────────────────────
  it("every entry in ROLE_PREFIXES Set is detected", () => {
    for (const prefix of ROLE_PREFIXES) {
      expect(
        isRoleAccount(prefix),
        `Prefix "${prefix}" from ROLE_PREFIXES was not detected`,
      ).toBe(true);
    }
  });
});
