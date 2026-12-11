import type { MusicSourceOrder } from '@ValenceContracts/schemas/MusicSources';

/**
 * A whole order with the kinds of source that were offered put in the order their rows were dragged
 * into, and those the server lacks kept after them as they were; or nothing where the rows are not
 * the kinds offered, each once.
 *
 * @param ids - The rows' ids, in their new order.
 * @param order - The whole order as it was.
 * @param offered - The kinds of source there were rows for.
 * @returns The order, or null.
 */
const inSourceOrder = (
  ids: readonly string[],
  order: MusicSourceOrder,
  offered: readonly string[],
): MusicSourceOrder | null => {
  const moved = ids.flatMap((id) => order.filter((kind) => kind === id && offered.includes(kind)));

  return moved.length === offered.length && new Set(moved).size === moved.length
    ? [...moved, ...order.filter((kind) => !offered.includes(kind))]
    : null;
};

export { inSourceOrder };
