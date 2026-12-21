import { useWindowDimensions } from 'react-native';
import { POSTER_WIDTH } from '@ValenceMobile/components/APoster/POSTER_WIDTH';
import { GRID_GAP } from '@ValenceMobile/components/APosterGrid/GRID_GAP';
import { howWideACell } from '@ValenceMobile/components/APosterGrid/howWideACell';
import { SCREEN_EDGE_DRAWN } from '@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN';
import { DRAWN_LARGER } from '@ValenceMobile/platform/DRAWN_LARGER';

/**
 * How many posters fit across the screen between its edges, and how wide each must be drawn for
 * the row to fill it exactly, a tablet's posters a step wider.
 *
 * @param asked - How many across, where the grid decides rather than the width.
 * @returns How many across, and the width of each.
 */
const useGridCells = (asked?: number): { across: number; cell: number } => {
  const { width } = useWindowDimensions();
  const room = width - SCREEN_EDGE_DRAWN * 2;
  const gap = GRID_GAP * DRAWN_LARGER;
  const across = asked ?? Math.max(1, Math.floor((room + gap) / (POSTER_WIDTH + gap)));

  return { across, cell: howWideACell(room, across, gap) };
};

export { useGridCells };
