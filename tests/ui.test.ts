/**
 * Unit tests for src/ui.ts  buildUI()
 *
 * These tests run without a Cloudflare Workers runtime — buildUI() is a pure
 * string-building function so no mocks or special setup are needed.
 */
import { describe, it, expect } from "vitest";
import { buildUI } from "../src/ui.js";

// ── Return value ──────────────────────────────────────────────────────────────

describe("buildUI() — return value", () => {
  it("returns a non-empty string", () => {
    expect(typeof buildUI()).toBe("string");
    expect(buildUI().length).toBeGreaterThan(0);
  });

  it("starts with an HTML doctype declaration", () => {
    expect(buildUI().trim().toLowerCase()).toMatch(/^<!doctype html>/);
  });

  it("contains a <head> section", () => {
    expect(buildUI()).toContain("<head>");
  });

  it("contains a <body> section", () => {
    expect(buildUI()).toContain("<body>");
  });

  it("contains a closing </html> tag", () => {
    expect(buildUI()).toContain("</html>");
  });
});

// ── Core UI elements ──────────────────────────────────────────────────────────

describe("buildUI() — UI elements", () => {
  const html = buildUI();

  it("contains the page title", () => {
    expect(html).toContain("Email");
    expect(html).toContain("Domain Intelligence");
  });

  it('contains the email input element (id="email-input")', () => {
    expect(html).toContain('id="email-input"');
  });

  it('contains the validate button (id="validate-btn")', () => {
    expect(html).toContain('id="validate-btn"');
  });

  it('contains the results container (id="results")', () => {
    expect(html).toContain('id="results"');
  });

  it('contains the loading indicator (id="loading")', () => {
    expect(html).toContain('id="loading"');
  });

  it('contains the error banner (id="error-banner")', () => {
    expect(html).toContain('id="error-banner"');
  });

  it('contains the score circle element (id="score-circle")', () => {
    expect(html).toContain('id="score-circle"');
  });

  it('contains the raw JSON viewer (id="raw-json")', () => {
    expect(html).toContain('id="raw-json"');
  });

  it("contains the example email chips", () => {
    expect(html).toContain("gmail.com");
    expect(html).toContain("mailinator.com");
  });
});

// ── External links ────────────────────────────────────────────────────────────

describe("buildUI() — links", () => {
  const html = buildUI();

  it("links to the RapidAPI listing", () => {
    expect(html).toContain("rapidapi.com");
  });
});

// ── Feature labels ────────────────────────────────────────────────────────────

describe("buildUI() — feature coverage labels", () => {
  const html = buildUI().toLowerCase();

  it("mentions syntax / format validation", () => {
    expect(html).toMatch(/syntax|format/);
  });

  it("mentions MX lookup", () => {
    expect(buildUI()).toContain("MX");
  });

  it("mentions disposable detection", () => {
    expect(html).toContain("disposable");
  });

  it("mentions quality score", () => {
    expect(html).toContain("quality");
  });

  it("mentions SPF", () => {
    expect(buildUI()).toContain("SPF");
  });

  it("mentions DMARC", () => {
    expect(buildUI()).toContain("DMARC");
  });
});

// ── Proxy secret injection ────────────────────────────────────────────────────

describe("buildUI() — proxy secret handling", () => {
  it("never inlines a proxy secret", () => {
    const html = buildUI();
    expect(html).not.toContain("var PROXY_SECRET");
    expect(html).toContain('id="proxy-secret"');
  });

  it("never pre-fills the secret field", () => {
    expect(buildUI()).not.toMatch(/id="proxy-secret"[^>]*value="[^"]+"/);
  });

  it("builds the same output on every call (no secret-dependent rendering)", () => {
    expect(buildUI()).toBe(buildUI());
  });
});

// ── Client-side script ────────────────────────────────────────────────────────

describe("buildUI() — inline script", () => {
  const html = buildUI();

  it("contains a <script> tag", () => {
    expect(html).toContain("<script>");
  });

  it("defines the doValidate function", () => {
    expect(html).toContain("doValidate");
  });

  it("calls fetch with /validate and the proxy secret header", () => {
    expect(html).toContain("/validate?email=");
    expect(html).toContain("X-RapidAPI-Proxy-Secret");
  });

  it("uses encodeURIComponent for the email query param", () => {
    expect(html).toContain("encodeURIComponent");
  });
});
