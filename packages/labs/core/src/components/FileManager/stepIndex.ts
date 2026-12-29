/**
 * Where a key moves the focus to in a list or a grid of items.
 *
 * @param key - The key pressed.
 * @param at - Where the focus is now, or -1 where nothing has it yet.
 * @param count - How many items there are.
 * @param perRow - How many sit on a line, one for a list.
 * @returns Where the focus goes, or null where the key does not move it.
 */
const stepIndex = (key: string, at: number, count: number, perRow: number): number | null => {
  if (count === 0) return null;

  const from = at < 0 ? -1 : at;
  const to =
    key === 'ArrowDown'
      ? from < 0
        ? 0
        : from + perRow
      : key === 'ArrowUp'
        ? from < 0
          ? count - 1
          : from - perRow
        : key === 'ArrowRight' && perRow > 1
          ? from + 1
          : key === 'ArrowLeft' && perRow > 1
            ? from - 1
            : key === 'Home'
              ? 0
              : key === 'End'
                ? count - 1
                : null;

  return to === null ? null : Math.min(Math.max(to, 0), count - 1);
};

export { stepIndex };
