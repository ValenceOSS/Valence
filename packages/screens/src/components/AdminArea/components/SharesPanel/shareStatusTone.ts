import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { AdminShare } from '@ValenceContracts/schemas/Share';

const DAY_MS = 86_400_000;

/**
 * The colour a shared link's status is drawn in: green while it still opens, amber on its last day,
 * grey once it has run out or run its course, and red where somebody withdrew it.
 *
 * @param share - The link.
 * @param now - The time to measure from, in milliseconds.
 * @returns The badge tone.
 */
const shareStatusTone = (share: AdminShare, now: number): BadgeTone => {
  if (share.isRevoked) {
    return 'error';
  }

  if ((share.expiresAt !== null && Date.parse(share.expiresAt) <= now) || share.isSpent) {
    return 'ended';
  }

  return share.expiresAt !== null && Date.parse(share.expiresAt) - now <= DAY_MS
    ? 'warning'
    : 'success';
};

export { shareStatusTone };
