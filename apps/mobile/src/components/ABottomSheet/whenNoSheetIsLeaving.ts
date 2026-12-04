import { SHEETS_LEAVING } from '@ValenceMobile/components/ABottomSheet/SHEETS_LEAVING';

const LOOK_EVERY_MS = 32;

const WAIT_AT_MOST_MS = 1500;

/**
 * Settles once no sheet is on its way out, for a window about to open over the app: an iPhone
 * refuses to show a window while another is still being put away, and closes one shown over a sheet
 * along with the sheet, so one opened from a choice made in a sheet would never appear. It first
 * looks a frame later, since the choice is made before the sheet has been drawn again as going.
 * Settles anyway after a moment and a half, so nothing waits forever on a sheet that never said it
 * had gone.
 *
 * @returns A promise settled once the sheets have gone.
 */
const whenNoSheetIsLeaving = (): Promise<void> =>
  new Promise((resolve) => {
    const givesUpAt = Date.now() + WAIT_AT_MOST_MS;
    const look = () => {
      if (SHEETS_LEAVING.size === 0 || Date.now() >= givesUpAt) {
        resolve();

        return;
      }

      setTimeout(look, LOOK_EVERY_MS);
    };

    setTimeout(look, LOOK_EVERY_MS);
  });

export { whenNoSheetIsLeaving };
