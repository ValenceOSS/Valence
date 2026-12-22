import { PLAYERS_APART } from '@ValenceMobile/audio/PLAYERS_APART';
import { SCREEN_EDGE_DRAWN } from '@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN';

const COLUMN = 560;

const COLUMN_AT_LEAST = 440;

const NARROW_AT_MOST = 600;

const BESIDE_AT_LEAST = 400;

/**
 * How a full player is laid out on a screen of a size: held wide with room for both, as a tablet's
 * on its side or an opened Duo's, it keeps to a column of its own with a panel beside it, the
 * column narrowing where the screen is only just wide enough; otherwise it is one column, kept to
 * the middle where the screen is wider than a phone's.
 *
 * @param width - How wide the screen is.
 * @param height - How tall the screen is.
 * @param sides - How much of its left and right the phone keeps clear, together, as the page does.
 * @returns Whether a panel stands beside it, and how wide its own column is.
 */
const playerColumns = (width: number, height: number, sides = 0) => {
  const room = width - SCREEN_EDGE_DRAWN * 2 - sides;
  const leftOver = room - PLAYERS_APART - BESIDE_AT_LEAST;
  const isSideBySide = width > height && leftOver >= COLUMN_AT_LEAST;

  return {
    isSideBySide,
    across: isSideBySide ? Math.min(leftOver, COLUMN) : Math.min(room, NARROW_AT_MOST),
  };
};

export { playerColumns };
