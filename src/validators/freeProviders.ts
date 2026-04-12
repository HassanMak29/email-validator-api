import { FREE_PROVIDERS } from '../data/freeProviders.js';
import type { FreeProviderResult } from '../types.js';

/**
 * Returns whether the domain belongs to a known free email provider, and if
 * so, the provider's display name.
 *
 * @param domain - The domain portion of the email, already lowercased.
 */
export function isFreeProvider(domain: string): FreeProviderResult {
  const providerName = FREE_PROVIDERS.get(domain) ?? null;
  return { is_free: providerName !== null, provider_name: providerName };
}
