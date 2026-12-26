/**
 * Severity and rule-status chip styling.
 *
 * Lives in its own module because both the client-side detections index and the
 * server-rendered rule pages need it — lib/detections.ts touches `fs` and can
 * never be imported from a client component.
 */

import type { RuleStatus, Severity } from './detections';

export const SEVERITY_STYLE: Record<Severity, string> = {
  critical: 'wr-tag is-red',
  high: 'wr-tag is-red',
  medium: 'wr-tag is-amber',
  low: 'wr-tag',
  informational: 'wr-tag',
};

/** The colour is on the border and the text stays on ink, so both themes can read it. */
export const STATUS_STYLE: Record<RuleStatus, string> = {
  stable: 'wr-tag is-green',
  test: 'wr-tag is-amber',
  experimental: 'wr-tag',
  deprecated: 'wr-tag line-through',
};
