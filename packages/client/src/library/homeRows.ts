import { collapseToShows } from '@ValenceCore/functions/collapseToShows';
import { roundOrder } from '@ValenceCore/functions/roundOrder';
import { titleKeyOf } from '@ValenceCore/functions/titleKeyOf';
import { shelfTitle } from '@ValenceClient/library/shelfTitle';
import type { HomeShelf } from '@ValenceContracts/schemas/HomeShelves';
import { HOME_ROW_SIZE } from '@ValenceContracts/constants/HOME_ROW_SIZE';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { BecauseYouWatchedRow } from '@ValenceContracts/schemas/Likeness';
import type { Season } from '@ValenceContracts/constants/SEASONS';
import { SEASON_ROW_TITLES } from '@ValenceClient/library/SEASON_ROW_TITLES';
import type { Rail, RailOpens } from '@ValenceClient/library/groupIntoRails';
import { railOpensOf } from '@ValenceClient/library/railOpensOf';
import { RESUMING } from '@ValenceClient/library/groupIntoRails';
import { say } from '@ValenceI18n/say';

type HomeRowsInput = {
  resuming: MediaSummary[];
  picked: MediaSummary[];
  recent: MediaSummary[];
  seasonal?: { season: Season; items: MediaSummary[] } | null;
  because: BecauseYouWatchedRow[];
  acclaimed: MediaSummary[];
  genres: { genre: string; items: MediaSummary[] }[];
  decades: { decade: number; items: MediaSummary[] }[];
  more: {
    id: string;
    title: string;
    items: MediaSummary[];
    opens?: RailOpens | null;
    genre?: string | null;
  }[];
  fromPlugins?: { id: string; title: string; items: MediaSummary[] }[];
  again?: number;
  shelves?: readonly HomeShelf[];
};

const ROW_LIMIT: number = HOME_ROW_SIZE.most;

const MIN_ROW: number = HOME_ROW_SIZE.fewest;

/**
 * Drops the second and later appearance of anything, keeping the order it was given in.
 *
 * @param items - What might hold the same thing twice.
 * @returns Each thing once.
 */
const unique = (items: readonly MediaSummary[]): MediaSummary[] => [
  ...new Map(items.map((media) => [media.id, media])).values(),
];

/**
 * One row, or none where there is too little in it to be worth a row of its own.
 *
 * @param id - What the row is known by.
 * @param title - What the row says it is.
 * @param items - What goes in it, best first.
 * @param isCollapsed - Whether a programme's episodes stand as one card for the programme.
 * @param fewest - How few it may hold and still be drawn.
 * @returns The row, or nothing.
 */
const row = (
  id: string,
  title: string,
  items: readonly MediaSummary[],
  isCollapsed = true,
  fewest = MIN_ROW,
): Rail[] => {
  const shown = (isCollapsed ? collapseToShows(unique(items)) : unique(items)).slice(0, ROW_LIMIT);

  return shown.length < fewest ? [] : [{ id, title, items: shown, standsForShows: isCollapsed }];
};

/**
 * Rows that lead somewhere when their title is pressed, to the fuller page of what they were drawn
 * from.
 *
 * @param rails - The rows.
 * @param opens - Where they lead, or null where nowhere.
 * @returns The rows, leading there.
 */
const leadingTo = (rails: Rail[], opens: RailOpens | null): Rail[] =>
  opens === null ? rails : rails.map((rail) => ({ ...rail, opens }));

/**
 * Rows drawn from a genre, marked with it, so the page can offer to keep that genre off it.
 *
 * @param rails - The rows.
 * @param genre - The genre they are drawn from, or null where none.
 * @returns The rows, marked.
 */
const ofGenre = (rails: Rail[], genre: string | null): Rail[] =>
  genre === null ? rails : rails.map((rail) => ({ ...rail, genre }));

/**
 * Rows by category — genres, then decades, then the further angles on them — in which each title
 * stands once, in the first row that has it. A film that is both action and adventure is offered
 * under action and left out of adventure, rather than the same posters filling row after row. A row
 * left with too little once its repeats are gone is not drawn, and its titles stay free for the next.
 *
 * @param candidates - Each row's id, title and items, best first, in the order the rows appear, and
 *   where its title leads.
 * @returns The rows to draw.
 */
const categoryRows = (
  candidates: readonly {
    id: string;
    title: string;
    items: readonly MediaSummary[];
    opens?: RailOpens | null;
    genre?: string | null;
  }[],
): Rail[] => {
  const placed = new Set<string>();

  return candidates.flatMap(({ id, title, items, opens = null, genre = null }) => {
    const fresh = collapseToShows(unique(items)).filter((media) => !placed.has(titleKeyOf(media)));
    const drawn = ofGenre(leadingTo(row(id, title, fresh), opens), genre);

    for (const media of drawn.flatMap((one) => one.items)) {
      placed.add(titleKeyOf(media));
    }

    return drawn;
  });
};

/**
 * The category rows again, round after round, each round in an order of its own, so the page goes on
 * for as long as somebody keeps scrolling once every row the library can make has been shown.
 *
 * @param rows - The category rows as first drawn.
 * @param count - How many rows to draw again.
 * @returns The rows drawn again, each known by its round and place.
 */
const comeRoundAgain = (rows: readonly Rail[], count: number): Rail[] =>
  rows.length === 0
    ? []
    : Array.from({ length: count }, (_, at) => {
        const round = Math.floor(at / rows.length) + 1;
        const place = at % rows.length;
        const drawn = rows[roundOrder(rows.length, round)[place] ?? place];

        return drawn === undefined
          ? []
          : [{ ...drawn, id: ['again', round.toString(), place.toString()].join(':') }];
      }).flat();

/**
 * The rows the front page is browsed by: carrying on, what is new, the films of the season,
 * what somebody is likely to want, what is like what they watched lately, what is well thought of, the rows plugins add that
 * this profile chose, a row for each of a handful of genres, and then the decades the library
 * spans.
 *
 * Every row is bounded, so a server holding six thousand films is still a page of a dozen rows
 * rather than one row six thousand long — the rest is what the sections along the top and search
 * are for. A film may stand in one of the rows at the top and in one category besides, since a
 * thriller that is also new is both, but never in two categories.
 * Continue watching stands a programme as one card for it, held by the episode watched last so
 * opening it carries on from there; every other row stands a programme as one card for the whole
 * programme, whichever of its episodes happened to be read to represent it.
 * Recently added is drawn with even one thing in it, since it is the row every library has — a
 * server holding three films would otherwise open on a hero over nothing.
 * Once every category row has been shown, they come round again, as many as are asked for. A
 * server that serves the endless shelves itself sends them ready, already kept from repeating what
 * is above them, and they follow the rest as they are.
 *
 * @param input - What each row was asked to hold.
 * @returns The rows to draw, in the order they should appear.
 */
const homeRows = ({
  resuming,
  picked,
  recent,
  seasonal = null,
  because,
  acclaimed,
  genres,
  decades,
  more,
  fromPlugins = [],
  again = 0,
  shelves = [],
}: HomeRowsInput): Rail[] => {
  const categories = categoryRows([
    ...genres.map(({ genre, items }) => ({
      id: `genre:${genre}`,
      title: genre,
      items,
      opens: railOpensOf({ genre, decade: null }),
      genre,
    })),
    ...decades.map(({ decade, items }) => ({
      id: `decade:${decade.toString()}`,
      title: shelfTitle({ genre: null, order: null, decade, page: 0 }),
      items,
      opens: railOpensOf({ genre: null, decade }),
    })),
    ...more,
  ]);

  return [
    ...row(RESUMING, say('common.continueWatching'), resuming, false, 1).map((rail) => ({
      ...rail,
      standsForShows: true,
    })),
    ...row('recent', say('common.recentlyAdded'), recent, true, 1),
    ...(seasonal === null
      ? []
      : leadingTo(
          row(
            `seasonal:${seasonal.season}`,
            say(SEASON_ROW_TITLES[seasonal.season]),
            seasonal.items,
          ),
          { section: 'films', filters: `occasion:${seasonal.season}` },
        )),
    ...row('picked', say('client.library.homeRows.pickedForYou'), picked),
    ...because.flatMap(({ watched, items }) =>
      row(
        `because:${watched.seriesId ?? watched.mediaId}`,
        say('client.library.homeRows.becauseYouWatchedTitle', { title: watched.title }),
        items,
      ),
    ),
    ...row('acclaimed', say('client.library.homeRows.criticallyAcclaimed'), acclaimed),
    ...fromPlugins.flatMap(({ id, title, items }) => row(id, title, items, true, 1)),
    ...categories,
    ...comeRoundAgain(categories, again),
    ...shelves.flatMap(({ id, items, ...drawnFrom }) =>
      ofGenre(
        leadingTo(
          [{ id, title: shelfTitle(drawnFrom), items, standsForShows: true }],
          railOpensOf(drawnFrom),
        ),
        drawnFrom.genre,
      ),
    ),
  ];
};

export type { HomeRowsInput };

export { homeRows, ROW_LIMIT, MIN_ROW };
