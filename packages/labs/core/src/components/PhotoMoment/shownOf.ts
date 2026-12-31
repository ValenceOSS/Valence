const ROWS = 3;
const LEAD_CELLS = 4;

/** How a moment lays out its photos: whether there are enough to set the lead photo large across four cells, how many fit in its first three rows, and how many are left over for its last tile to count. */
const shownOf = (
  count: number,
  columns: number,
  expanded: boolean,
): { lead: boolean; shown: number; hidden: number } => {
  const lead = count >= columns * 2 - LEAD_CELLS + 1;
  const room = columns * ROWS - (lead ? LEAD_CELLS - 1 : 0);
  if (expanded || count <= room) return { lead, shown: count, hidden: 0 };
  return { lead, shown: room, hidden: count - room + 1 };
};

export { shownOf };
