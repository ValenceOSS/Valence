import { MUSIC_SOURCE_KINDS } from '@ValenceContracts/schemas/MusicSources';
import type { MusicSourceOrder } from '@ValenceContracts/schemas/MusicSources';

/**
 * The kinds of source in the order of the ids a table was dragged into, or nothing where they are
 * not every kind once.
 *
 * @param ids - The rows' ids, in their new order.
 * @returns The order, or null.
 */
const inSourceOrder = (ids: readonly string[]): MusicSourceOrder | null => {
  const order = ids.flatMap((id) => MUSIC_SOURCE_KINDS.filter((kind) => kind === id));

  return order.length === MUSIC_SOURCE_KINDS.length && new Set(order).size === order.length
    ? order
    : null;
};

export { inSourceOrder };
