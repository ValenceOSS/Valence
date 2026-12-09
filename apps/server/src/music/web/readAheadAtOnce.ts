/**
 * Reads each of a list ahead, a few at a time and in the list's order, so what is first in it is
 * there first, without starting everything at once.
 *
 * @param items - What to read, first first.
 * @param atOnce - How many to read at once.
 * @param read - How to read one; what it answers is not kept, and a failure is left alone.
 */
const readAheadAtOnce = async <Item, Read>(
  items: readonly Item[],
  atOnce: number,
  read: (item: Item) => Promise<Read>,
): Promise<void> => {
  let next = 0;

  const reader = async (): Promise<void> => {
    while (next < items.length) {
      const item = items[next];

      next += 1;

      if (item !== undefined) {
        await read(item).catch(() => null);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, reader));
};

export { readAheadAtOnce };
