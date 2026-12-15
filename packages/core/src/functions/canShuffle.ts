import { randomEpisode } from '@ValenceCore/functions/randomEpisode';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

/**
 * Says whether a programme is worth shuffling: it has more than one episode, and at least one of
 * them is a numbered episode outside the specials that a shuffle could start on.
 *
 * @param items - The programme's episodes.
 * @returns True where a shuffle would have somewhere to start.
 */
const canShuffle = (items: readonly MediaSummary[]): boolean =>
  items.length > 1 && randomEpisode(items, new Set(), () => 0) !== null;

export { canShuffle };
