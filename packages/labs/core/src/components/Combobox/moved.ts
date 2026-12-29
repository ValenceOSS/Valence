/**
 * Moves one entry of a list to another place in it, leaving the list as it was when either place is out of range.
 *
 * @param list - The entries in their current order.
 * @param from - Where the entry is.
 * @param to - Where it goes.
 * @returns The entries in their new order.
 */
const moved = <Entry>(list: readonly Entry[], from: number, to: number): Entry[] => {
  const entry = list[from];
  if (entry === undefined || to < 0 || to >= list.length || from === to) return [...list];
  const next = list.filter((_, index) => index !== from);
  next.splice(to, 0, entry);
  return next;
};

export { moved };
