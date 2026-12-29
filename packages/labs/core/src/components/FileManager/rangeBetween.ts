/**
 * The ids from one item to another, either way round, as a shift-click picks them.
 *
 * @param ids - Every item's id, in the order shown.
 * @param from - Where the range starts.
 * @param to - Where it ends.
 * @returns The ids between them, both included.
 */
const rangeBetween = (ids: readonly string[], from: string, to: string): string[] => {
  const start = ids.indexOf(from);
  const end = ids.indexOf(to);

  if (start < 0 || end < 0) return [to];

  return ids.slice(Math.min(start, end), Math.max(start, end) + 1);
};

export { rangeBetween };
