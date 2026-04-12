// ── CF Workers environment bindings ──────────────────────────────────────────
export interface Env {
  EMAIL_CACHE: KVNamespace;
  RAPIDAPI_PROXY_SECRET: string;
}

// ── DNS ───────────────────────────────────────────────────────────────────────
export interface MxRecord {
  /** SMTP hostname for the domain (trailing dot stripped). */
  exchange: string;
  /** Lower value = higher priority. */
  priority: number;
}

/** Shape of a single record in a Cloudflare DoH JSON response. */
export interface DnsJsonAnswer {
  name: string;
  /** Numeric DNS type (1=A, 15=MX, 16=TXT, 28=AAAA). */
  type: number;
  TTL: number;
  data: string;
}

/** Top-level structure of a Cloudflare DoH JSON response. */
export interface DnsJsonResponse {
  /** 0 = NOERROR, 3 = NXDOMAIN, etc. */
  Status: number;
  Answer?: DnsJsonAnswer[];
}

// ── Validators ───────────────────────────────────────────────────────────────
export interface SyntaxResult {
  valid: boolean;
  error?: string;
}

export interface DnsResult {
  is_mx_valid: boolean;
  mx_records: MxRecord[];
  has_spf: boolean;
  has_dmarc: boolean;
}

export interface FreeProviderResult {
  is_free: boolean;
  provider_name: string | null;
}

// ── API response ──────────────────────────────────────────────────────────────
export interface EmailValidationResponse {
  /** Lowercased, normalised email that was validated. */
  email: string;
  /**
   * Convenience flag: true when the address is syntactically valid AND the
   * domain has at least one MX record.  The most common check consumers need.
   */
  is_valid: boolean;
  /** RFC 5321/5322 syntax check. */
  is_format_valid: boolean;
  /** Human-readable reason when is_format_valid is false. */
  format_error?: string;
  /** Domain appears on a known disposable/temporary-email blocklist. */
  is_disposable: boolean;
  /** Local part is a role address (admin@, info@, noreply@, …). */
  is_role_account: boolean;
  /** Domain belongs to a free email provider (Gmail, Yahoo, …). */
  is_free_email: boolean;
  /** Display name of the provider, or null if unknown / not free. */
  provider_name: string | null;
  /** Domain has at least one valid MX record. */
  is_mx_valid: boolean;
  /** MX records sorted by ascending priority. */
  mx_records: MxRecord[];
  /** Domain publishes an SPF TXT record. */
  has_spf: boolean;
  /** Domain publishes a DMARC TXT record. */
  has_dmarc: boolean;
  /**
   * Overall quality score from 0.0 (worst) to 1.0 (best).
   * Computed from the weighted combination of all checks above.
   */
  quality_score: number;
  /**
   * If the domain looks like a typo of a popular provider, this field
   * contains the corrected email address.  null otherwise.
   */
  autocorrect_suggestion: string | null;
  /** true when this response was served from the KV cache. */
  cached: boolean;
}

// ── Score inputs ──────────────────────────────────────────────────────────────
export interface ScoreInputs {
  is_format_valid: boolean;
  is_mx_valid: boolean;
  is_disposable: boolean;
  is_role_account: boolean;
  is_free_email: boolean;
  has_spf: boolean;
  has_dmarc: boolean;
}
