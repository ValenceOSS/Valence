const FEWEST = 3;
const MOST = 8;
const GAP = 6;

/** How many columns of tiles a moment fits across a width, keeping each tile at about the size asked for. */
const columnsFor = (width: number, tile: number): number =>
  Math.min(Math.max(Math.floor((width + GAP) / (tile + GAP)), FEWEST), MOST);

export { columnsFor };
