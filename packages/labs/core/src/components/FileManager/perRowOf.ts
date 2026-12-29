/**
 * How many items sit on the first line of a container, so arrow keys move by a whole row of a grid.
 *
 * @param container - The element holding the items.
 * @returns How many items share the first item's line, at least one.
 */
const perRowOf = (container: HTMLElement | null): number => {
  const items = container?.querySelectorAll<HTMLElement>('[data-entry]') ?? [];
  const first = items[0]?.offsetTop;
  let count = 0;

  for (const item of items) {
    if (item.offsetTop !== first) break;
    count += 1;
  }

  return Math.max(count, 1);
};

export { perRowOf };
