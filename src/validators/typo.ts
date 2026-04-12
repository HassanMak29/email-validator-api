import { POPULAR_DOMAINS_FOR_TYPO } from '../data/freeProviders.js';

/**
 * Compute the Levenshtein edit distance between two strings.
 * Uses the space-optimised single-row DP approach.
 */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,      // insertion
        prev[j] + 1,          // deletion
        prev[j - 1] + cost,   // substitution
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[b.length];
}

/**
 * If the domain part of an email looks like a common typo of a popular
 * provider, return the corrected full email address.  Otherwise return null.
 *
 * Threshold: Levenshtein distance ≤ 2.
 * Exact matches are skipped (already correct).
 */
export function getSuggestion(email: string): string | null {
  const atIndex = email.lastIndexOf('@');
  if (atIndex === -1) return null;

  const localPart = email.substring(0, atIndex).toLowerCase();
  const domain = email.substring(atIndex + 1).toLowerCase();

  // Never suggest a correction when the domain is already a top-tier domain
  if (POPULAR_DOMAINS_FOR_TYPO.includes(domain)) return null;

  let bestDomain: string | null = null;
  let bestDistance = Infinity;

  for (const popular of POPULAR_DOMAINS_FOR_TYPO) {
    const d = levenshtein(domain, popular);
    if (d > 0 && d <= 2 && d < bestDistance) {
      bestDistance = d;
      bestDomain = popular;
    }
  }

  return bestDomain !== null ? `${localPart}@${bestDomain}` : null;
}
