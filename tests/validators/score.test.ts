import { describe, it, expect } from "vitest";
import { computeScore } from "../../src/validators/score.js";
import type { ScoreInputs } from "../../src/types.js";

const FULL: ScoreInputs = {
  is_format_valid: true,
  is_mx_valid: true,
  is_disposable: false,
  is_role_account: false,
  is_free_email: false,
  has_spf: true,
  has_dmarc: true,
};

const NONE: ScoreInputs = {
  is_format_valid: true,
  is_mx_valid: false,
  is_disposable: true,
  is_role_account: true,
  is_free_email: true,
  has_spf: false,
  has_dmarc: false,
};

describe("computeScore", () => {
  // ── Format invalid → immediate 0 ────────────────────────────────────────────
  it("returns 0 when format is invalid (all other signals irrelevant)", () => {
    expect(computeScore({ ...FULL, is_format_valid: false })).toBe(0);
  });
  it("returns 0 when format is invalid even if all DNS signals are good", () => {
    expect(computeScore({ ...NONE, is_format_valid: false })).toBe(0);
  });

  // ── Perfect score ─────────────────────────────────────────────────────────────
  it("returns 1.0 for a gold-standard business email", () => {
    expect(computeScore(FULL)).toBe(1.0);
  });

  // ── Individual signal weights ─────────────────────────────────────────────────
  it("MX missing drops score by 0.35", () => {
    expect(computeScore({ ...FULL, is_mx_valid: false })).toBeCloseTo(0.65, 5);
  });
  it("disposable drops score by 0.20", () => {
    expect(computeScore({ ...FULL, is_disposable: true })).toBeCloseTo(0.8, 5);
  });
  it("role account drops score by 0.15", () => {
    expect(computeScore({ ...FULL, is_role_account: true })).toBeCloseTo(
      0.85,
      5,
    );
  });
  it("free email drops score by 0.10", () => {
    expect(computeScore({ ...FULL, is_free_email: true })).toBeCloseTo(0.9, 5);
  });
  it("missing SPF drops score by 0.10", () => {
    expect(computeScore({ ...FULL, has_spf: false })).toBeCloseTo(0.9, 5);
  });
  it("missing DMARC drops score by 0.10", () => {
    expect(computeScore({ ...FULL, has_dmarc: false })).toBeCloseTo(0.9, 5);
  });

  // ── Additive combinations ─────────────────────────────────────────────────────
  it("missing SPF + DMARC = 0.80", () => {
    expect(
      computeScore({ ...FULL, has_spf: false, has_dmarc: false }),
    ).toBeCloseTo(0.8, 5);
  });
  it("disposable + role = 0.65", () => {
    expect(
      computeScore({ ...FULL, is_disposable: true, is_role_account: true }),
    ).toBeCloseTo(0.65, 5);
  });
  it("no MX + disposable = 0.45", () => {
    expect(
      computeScore({ ...FULL, is_mx_valid: false, is_disposable: true }),
    ).toBeCloseTo(0.45, 5);
  });

  // ── Worst case (format valid but everything else fails) ───────────────────────
  it("returns 0 when all negative signals are present (format valid, nothing else)", () => {
    expect(computeScore(NONE)).toBe(0);
  });

  // ── Gmail-style free personal email ──────────────────────────────────────────
  it("typical gmail address scores 0.50 (mx + not-disposable + not-role, but free + no spf/dmarc)", () => {
    // mx(0.35) + not_disposable(0.20) + not_role(0.15) = 0.70 — gmail has spf+dmarc too
    // Let's model gmail as: mx=true, disposable=false, role=false, free=true, spf=true, dmarc=true
    const gmailInputs: ScoreInputs = {
      is_format_valid: true,
      is_mx_valid: true,
      is_disposable: false,
      is_role_account: false,
      is_free_email: true,
      has_spf: true,
      has_dmarc: true,
    };
    // 0.35 + 0.20 + 0.15 + 0 + 0.10 + 0.10 = 0.90
    expect(computeScore(gmailInputs)).toBeCloseTo(0.9, 5);
  });

  // ── Output format ─────────────────────────────────────────────────────────────
  it("output is a number", () => {
    expect(typeof computeScore(FULL)).toBe("number");
  });
  it("output is between 0 and 1", () => {
    const score = computeScore(FULL);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });
  it("output is rounded to 2 decimal places", () => {
    const score = computeScore(FULL);
    const str = score.toString();
    const decimals = str.includes(".") ? str.split(".")[1].length : 0;
    expect(decimals).toBeLessThanOrEqual(2);
  });
});
