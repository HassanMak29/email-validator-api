import type { DnsJsonResponse, DnsResult, MxRecord } from "../types.js";

const DOH_BASE = "https://cloudflare-dns.com/dns-query";
const DOH_HEADERS = { Accept: "application/dns-json" };

/** 5-second abort signal for each individual DNS fetch. */
const dnsSignal = () => AbortSignal.timeout(5_000);

/**
 * Fetch a DNS record type for a given name using Cloudflare's DoH JSON API.
 * Returns null on network error or non-200 HTTP response.
 */
async function fetchDns(
  name: string,
  type: string,
): Promise<DnsJsonResponse | null> {
  const url = `${DOH_BASE}?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
  try {
    const res = await fetch(url, { headers: DOH_HEADERS, signal: dnsSignal() });
    if (!res.ok) return null;
    return (await res.json()) as DnsJsonResponse;
  } catch {
    return null;
  }
}

/**
 * Perform parallel MX, SPF, and DMARC lookups for a domain.
 *
 * Uses Cloudflare DoH (DNS-over-HTTPS) JSON API — works natively inside
 * Cloudflare Workers via `fetch()`.  No Node.js `dns` module required.
 *
 * All three DNS queries run concurrently via `Promise.all`.
 * Each query has a 5-second timeout via `AbortSignal.timeout()`.
 */
export async function lookupDns(domain: string): Promise<DnsResult> {
  const [mxData, txtData, dmarcData] = await Promise.all([
    fetchDns(domain, "MX"),
    fetchDns(domain, "TXT"),
    fetchDns(`_dmarc.${domain}`, "TXT"),
  ]);

  // ── MX records ───────────────────────────────────────────────────────────────
  const mx_records: MxRecord[] = [];
  if (mxData && mxData.Status === 0 && Array.isArray(mxData.Answer)) {
    for (const answer of mxData.Answer) {
      // Type 15 = MX.  Data format: "<priority> <exchange>"
      if (answer.type === 15) {
        const spaceIdx = answer.data.indexOf(" ");
        if (spaceIdx !== -1) {
          const priority = parseInt(answer.data.substring(0, spaceIdx), 10);
          // Strip trailing dot that DoH responses include on FQDN values.
          const exchange = answer.data
            .substring(spaceIdx + 1)
            .replace(/\.$/, "");
          if (!isNaN(priority) && exchange.length > 0) {
            mx_records.push({ priority, exchange });
          }
        }
      }
    }
    mx_records.sort((a, b) => a.priority - b.priority);
  }

  // ── SPF (TXT record starting with "v=spf1") ──────────────────────────────────
  let has_spf = false;
  if (txtData && txtData.Status === 0 && Array.isArray(txtData.Answer)) {
    has_spf = txtData.Answer.some(
      // Type 16 = TXT.  Data may be double-quoted by Cloudflare DoH.
      (a) => a.type === 16 && a.data.replace(/^"|"$/g, "").startsWith("v=spf1"),
    );
  }

  // ── DMARC (TXT record at _dmarc.<domain> starting with "v=DMARC1") ───────────
  let has_dmarc = false;
  if (dmarcData && dmarcData.Status === 0 && Array.isArray(dmarcData.Answer)) {
    has_dmarc = dmarcData.Answer.some(
      (a) =>
        a.type === 16 && a.data.replace(/^"|"$/g, "").startsWith("v=DMARC1"),
    );
  }

  return {
    is_mx_valid: mx_records.length > 0,
    mx_records,
    has_spf,
    has_dmarc,
  };
}
