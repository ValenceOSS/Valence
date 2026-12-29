import { TITLE_STATUS_NAMES } from '@ValenceClient/requests/TITLE_STATUS_NAMES';
import { TITLE_STATUS_TONES } from '@ValenceScreens/requests/TITLE_STATUS_TONES';
import type { CatalogueEntry } from '@ValenceContracts/schemas/AdminCatalogue';
import type { MediaTileMeter } from '@ValenceLabs/core/components/MediaTile/MediaTile.types';
import { say } from '@ValenceI18n/say';

/**
 * The bar under a Catalogue poster: coloured by where the title stands, and filled to how much of
 * it is held where it is still on its way or missing something, with a word on hover saying so.
 *
 * @param entry - The title.
 * @returns The bar.
 */
const meterOf = (entry: CatalogueEntry): MediaTileMeter => {
  const isPart =
    (entry.status === 'downloading' || entry.status === 'queued' || entry.status === 'missing') &&
    entry.total > 0;
  const status = TITLE_STATUS_NAMES[entry.status];

  return {
    value: isPart ? (entry.held / entry.total) * 100 : 100,
    tone: TITLE_STATUS_TONES[entry.status].meter,
    label:
      entry.total > 1
        ? say('screens.adminArea.cataloguePanel.statusHeldOfTotal', {
            status,
            held: entry.held.toString(),
            total: entry.total.toString(),
          })
        : status,
  };
};

export { meterOf };
