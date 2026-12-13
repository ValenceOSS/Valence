/**
 * A list with one more entry, or without it, each entry once and the rest left in order.
 *
 * @param list - The list.
 * @param entry - The entry.
 * @param isIn - Whether the entry should be in the list.
 * @returns The list.
 */
const withOrWithout = (list: readonly string[], entry: string, isIn: boolean): string[] =>
  isIn ? [...new Set([...list, entry])] : list.filter((one) => one !== entry);

export { withOrWithout };
