import { collapseToShows } from '@ValenceCore/functions/collapseToShows';
import { HOME_ROW_SIZE } from '@ValenceContracts/constants/HOME_ROW_SIZE';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { Rail } from '@ValenceClient/library/groupIntoRails';
import { eachOnce } from '@ValenceClient/library/eachOnce';

/**
 * One row of a front page, or none where there is too little in it to be worth a row of its own.
 *
 * @param id - What the row is known by.
 * @param title - What the row says it is.
 * @param items - What goes in it, best first.
 * @param isCollapsed - Whether a programme's episodes stand as one card for the programme.
 * @param fewest - How few it may hold and still be drawn.
 * @returns The row, or nothing.
 */
const homeRow = (
  id: string,
  title: string,
  items: readonly MediaSummary[],
  isCollapsed = true,
  fewest: number = HOME_ROW_SIZE.fewest,
): Rail[] => {
  const shown = (isCollapsed ? collapseToShows(eachOnce(items)) : eachOnce(items)).slice(
    0,
    HOME_ROW_SIZE.most,
  );

  return shown.length < fewest ? [] : [{ id, title, items: shown, standsForShows: isCollapsed }];
};

export { homeRow };
