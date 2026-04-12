import type { ScoreInputs } from '../types.js';

/**
 * Weights assigned to each signal.  They sum to 1.0.
 *
 * | Signal              | Weight | Rationale                                 |
 * |---------------------|--------|--------------------------------------------|
 * | MX valid            |  0.35  | Hard requirement for deliverability        |
 * | Not disposable      |  0.20  | Strong indicator of intent                 |
 * | Not role account    |  0.15  | Personal inboxes have higher engagement    |
 * | Not free provider   |  0.10  | Business/custom domains signal seriousness |
 * | Has SPF             |  0.10  | Domain administration hygiene              |
 * | Has DMARC           |  0.10  | Domain administration hygiene              |
 */
const WEIGHTS = {
  is_mx_valid: 0.35,
  not_disposable: 0.20,
  not_role: 0.15,
  not_free: 0.10,
  has_spf: 0.10,
  has_dmarc: 0.10,
} as const;

/**
 * Compute a quality score in the range [0.0, 1.0].
 *
 * Returns 0 immediately when the email fails format validation.
 * The score is rounded to two decimal places.
 */
export function computeScore(inputs: ScoreInputs): number {
  if (!inputs.is_format_valid) return 0;

  let score = 0;
  if (inputs.is_mx_valid) score += WEIGHTS.is_mx_valid;
  if (!inputs.is_disposable) score += WEIGHTS.not_disposable;
  if (!inputs.is_role_account) score += WEIGHTS.not_role;
  if (!inputs.is_free_email) score += WEIGHTS.not_free;
  if (inputs.has_spf) score += WEIGHTS.has_spf;
  if (inputs.has_dmarc) score += WEIGHTS.has_dmarc;

  return Math.round(score * 100) / 100;
}
