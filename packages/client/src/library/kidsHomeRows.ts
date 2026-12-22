import { collapseToShows } from '@ValenceCore/functions/collapseToShows';
import { inBroadcastOrder } from '@ValenceCore/functions/inBroadcastOrder';
import { eachOnce } from '@ValenceClient/library/eachOnce';
import { homeRow } from '@ValenceClient/library/homeRow';
import { RESUMING } from '@ValenceClient/library/groupIntoRails';
import { HOME_ROW_SIZE } from '@ValenceContracts/constants/HOME_ROW_SIZE';
import type { Rail } from '@ValenceClient/library/groupIntoRails';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import { say } from '@ValenceI18n/say';

const YOUR_SHOWS = 'your-shows';

const THEIR_SHOWS = 'kids-shows';

const THEIR_FILMS = 'kids-films';

type KidsHomeRowsInput = {
  yourShows?: MediaSummary[];
  resuming: MediaSummary[];
  favourites: { showId: string; title: string; episodes: MediaSummary[]; lastWatchedId: string }[];
  collections: { id: string; name: string; items: MediaSummary[] }[];
  shows?: MediaSummary[];
  films?: MediaSummary[];
  fromPlugins?: { id: string; title: string; items: MediaSummary[] }[];
};

/**
 * A programme's episodes in the order they are watched, starting from the first of the season
 * somebody watched last and coming round to the earlier seasons after the rest.
 *
 * @param episodes - The programme's episodes, in any order.
 * @param lastWatchedId - The episode they watched last.
 * @returns The episodes, from that season on.
 */
const fromTheirSeason = (
  episodes: readonly MediaSummary[],
  lastWatchedId: string,
): MediaSummary[] => {
  const inOrder = eachOnce(episodes).sort(inBroadcastOrder);
  const season = inOrder.find((media) => media.id === lastWatchedId)?.seasonNumber;
  const from = Math.max(
    0,
    inOrder.findIndex((media) => season !== undefined && media.seasonNumber === season),
  );

  return [...inOrder.slice(from), ...inOrder.slice(0, from)];
};

/**
 * The few calm rows a kids’ front page is browsed by: the programmes they watch most, drawn round
 * and large so they are found by their look, then carrying on, each favourite programme's
 * episodes from the season they are on, the collections, then the best of the programmes they may
 * see and the best of the films, and last the rows of any plugin that may serve them.
 *
 * @param input - What each row was asked to hold.
 * @returns The rows to draw, in the order they should appear.
 */
const kidsHomeRows = ({
  yourShows = [],
  resuming,
  favourites,
  collections,
  shows = [],
  films = [],
  fromPlugins = [],
}: KidsHomeRowsInput): Rail[] => {
  const kinds = [
    ...homeRow(THEIR_SHOWS, say('common.shows'), collapseToShows(eachOnce(shows))),
    ...homeRow(THEIR_FILMS, say('common.films'), eachOnce(films)),
  ];

  return [
    ...(yourShows.length === 0
      ? []
      : [
          {
            id: YOUR_SHOWS,
            title: say('common.yourShows'),
            items: yourShows,
            standsForShows: true,
            isRound: true,
          },
        ]),
    ...homeRow(RESUMING, say('common.continueWatching'), resuming, false, 1).map((rail) => ({
      ...rail,
      standsForShows: true,
    })),
    ...favourites.flatMap(({ showId, title, episodes, lastWatchedId }) => {
      const shown = fromTheirSeason(episodes, lastWatchedId).slice(0, HOME_ROW_SIZE.most);
      const [first] = shown;

      return first === undefined || shown.length < HOME_ROW_SIZE.fewest
        ? []
        : [{ id: `show:${showId}`, title, items: shown, showOf: first, standsForShows: false }];
    }),
    ...collections.flatMap(({ id, name, items }) => homeRow(`collection:${id}`, name, items)),
    ...kinds,
    ...fromPlugins.flatMap(({ id, title, items }) => homeRow(id, title, items, false, 1)),
  ];
};

export type { KidsHomeRowsInput };

export { kidsHomeRows };
