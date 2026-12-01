import type { WatchProgress } from '@ValenceContracts/schemas/WatchProgress';

/**
 * Says when this viewer last watched something, so the episode they were on most lately can be told
 * apart from one they left part-way through long ago.
 *
 * @param progress - How far through each thing this viewer is, keyed by item.
 * @param mediaId - The item.
 * @returns When, in milliseconds, or null where they never have.
 */
const watchedAtFor = (progress: Map<string, WatchProgress>, mediaId: string): number | null => {
  const at = Date.parse(progress.get(mediaId)?.updatedAt ?? '');

  return Number.isNaN(at) ? null : at;
};

export { watchedAtFor };
