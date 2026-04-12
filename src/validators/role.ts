import { ROLE_PREFIXES } from '../data/rolePrefixes.js';

/**
 * Returns true when the local part of an email address is a well-known
 * role address (admin, info, noreply, …).
 *
 * @param localPart - The portion before the `@`, already lowercased.
 */
export function isRoleAccount(localPart: string): boolean {
  return ROLE_PREFIXES.has(localPart.toLowerCase());
}
