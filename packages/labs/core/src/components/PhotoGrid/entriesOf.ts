import type { PhotoGridEntry, PhotoGroup } from './PhotoGrid.types';
import { layoutRows } from './layoutRows';

const HEAD = 52;
const BETWEEN_GROUPS = 20;

/** Flattens the groups into the heading and photo rows the grid scrolls through, each with the height it takes up. */
const entriesOf = (
  groups: readonly PhotoGroup[],
  width: number,
  target: number,
  gap: number,
): PhotoGridEntry[] =>
  groups.flatMap((group) => {
    const rows = layoutRows(group.photos, width, target, gap);
    return [
      { kind: 'head' as const, group, size: HEAD },
      ...rows.map((row, n) => ({
        kind: 'row' as const,
        group,
        row,
        size: row.height + (n === rows.length - 1 ? BETWEEN_GROUPS : gap),
      })),
    ];
  });

export { entriesOf };
