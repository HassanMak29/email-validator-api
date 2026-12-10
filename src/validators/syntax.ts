import type { SyntaxResult } from "../types.js";

/**
 * Valid characters in the local part (unquoted) per RFC 5321 § 4.1.2.
 * Allows: a-z A-Z 0-9 and:  . ! # $ % & ' * + / = ? ^ _ ` { | } ~ -
 */
const LOCAL_CHARS_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;

/**
 * A domain label must start and end with an alphanumeric character and may
 * contain hyphens in the middle (RFC 1123 § 2.1).
 */
const LABEL_RE = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;

/**
 * TLD must be all-alpha (ICANN rules). Numeric-only TLDs do not exist.
 */
const TLD_RE = /^[a-zA-Z]{2,}$/;

/**
 * Validate email syntax.
 *
 * Checks performed (in order):
 *  1. Total length ≤ 254 characters (RFC 5321 § 4.5.3.1.3).
 *  2. Exactly one `@` (the last one for safety against injection).
 *  3. Local-part length ≤ 64 characters.
 *  4. Local-part has no leading/trailing/consecutive dots.
 *  5. Local-part contains only permitted characters.
 *  6. Domain is non-empty, ≤ 255 characters, has at least one dot.
 *  7. Domain has no leading/trailing/consecutive dots.
 *  8. Each domain label is 1–63 characters and matches LABEL_RE.
 *  9. TLD is at least 2 alpha characters.
 */
export function validateSyntax(email: string): SyntaxResult {
  // ── 1. Total length ─────────────────────────────────────────────────────────
  if (email.length > 254) {
    return { valid: false, error: "Email address exceeds 254 characters" };
  }

  // ── 2. @ symbol ─────────────────────────────────────────────────────────────
  const atIndex = email.indexOf("@");
  if (atIndex === -1) {
    return { valid: false, error: "Missing @ symbol" };
  }
  // Disallow multiple @ signs (could indicate header injection attempts)
  if (email.indexOf("@", atIndex + 1) !== -1) {
    return { valid: false, error: "Multiple @ symbols are not allowed" };
  }

  const localPart = email.substring(0, atIndex);
  const domain = email.substring(atIndex + 1);

  // ── 3. Local-part length ─────────────────────────────────────────────────────
  if (localPart.length === 0) {
    return { valid: false, error: "Local part is empty" };
  }
  if (localPart.length > 64) {
    return { valid: false, error: "Local part exceeds 64 characters" };
  }

  // ── 4. No leading / trailing / consecutive dots in local part ────────────────
  if (localPart.startsWith(".") || localPart.endsWith(".")) {
    return { valid: false, error: "Local part has a leading or trailing dot" };
  }
  if (localPart.includes("..")) {
    return { valid: false, error: "Local part contains consecutive dots" };
  }

  // ── 5. Local-part character set ──────────────────────────────────────────────
  if (!LOCAL_CHARS_RE.test(localPart)) {
    return { valid: false, error: "Local part contains invalid characters" };
  }

  // ── 6. Domain non-empty, length, has dot ─────────────────────────────────────
  if (domain.length === 0) {
    return { valid: false, error: "Domain part is empty" };
  }
  if (domain.length > 255) {
    return { valid: false, error: "Domain part exceeds 255 characters" };
  }
  if (!domain.includes(".")) {
    return { valid: false, error: "Domain has no dot — a TLD is required" };
  }

  // ── 7. No leading / trailing / consecutive dots in domain ────────────────────
  if (domain.startsWith(".") || domain.endsWith(".")) {
    return { valid: false, error: "Domain has a leading or trailing dot" };
  }
  if (domain.includes("..")) {
    return { valid: false, error: "Domain contains consecutive dots" };
  }

  // ── 8. Validate each label ───────────────────────────────────────────────────
  const labels = domain.split(".");
  for (const label of labels) {
    if (label.length === 0) {
      return { valid: false, error: "Domain contains an empty label" };
    }
    if (label.length > 63) {
      return {
        valid: false,
        error: `Domain label "${label}" exceeds 63 characters`,
      };
    }
    if (!LABEL_RE.test(label)) {
      return {
        valid: false,
        error: `Domain label "${label}" is invalid (must start/end with alphanumeric, hyphens allowed in between)`,
      };
    }
  }

  // ── 9. TLD ───────────────────────────────────────────────────────────────────
  const tld = labels[labels.length - 1];
  if (!TLD_RE.test(tld)) {
    return {
      valid: false,
      error: `TLD "${tld}" must contain only letters (minimum 2)`,
    };
  }

  return { valid: true };
}
