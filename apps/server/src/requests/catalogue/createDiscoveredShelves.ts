import { createAnswerKeeper } from '@ValenceServer/sources/createAnswerKeeper';
import { keepLastGood } from '@ValenceServer/sources/keepLastGood';
import { troubleWatch } from '@ValenceServer/sources/troubleWatch';
import { discoverShelves } from '@ValenceServer/requests/catalogue/discoverShelves';
import type { ShelfSources } from '@ValenceServer/requests/catalogue/discoverShelves';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';

type ShelvesAsked = { video: boolean; music: boolean; books: boolean };

type Discovered = Awaited<ReturnType<typeof discoverShelves>>;

type AnswerOf<Source extends keyof ShelfSources> = Awaited<ReturnType<ShelfSources[Source]>>;

const KEPT_FOR_MS = 30 * 60 * 1000;

const VIDEO: readonly MediaRequestKind[] = ['film', 'series'];

const MUSIC: readonly MediaRequestKind[] = ['album', 'artist'];

const BOOKS: readonly MediaRequestKind[] = ['book', 'bookSeries'];

/**
 * The shelves the Discover page opens on, kept for half an hour and refreshed before they run out,
 * so the page answers from what is kept rather than waiting on the catalogues it is drawn from.
 *
 * Only the shelves somebody could ask from are read: films and series where the server takes
 * requests for them, music charts where it takes them for music, and books where it takes them for
 * books, since every title on a shelf nobody can ask for would be left out anyway, and the
 * catalogue of books is the slowest of them to answer.
 *
 * Each catalogue's last good answer is kept apart from the others, so a refresh while one of them is
 * failing still brings in what every other one says now, and only the failing one's shelves stay as
 * they were. One that has not answered well since the server started has no shelves yet, and the
 * next refresh tries it again.
 *
 * @param sources - Where the shelves are read from.
 * @returns How to read the shelves for what somebody may ask for, and how to refresh every set of
 *   them the server could be asked for.
 */
const createDiscoveredShelves = (sources: ShelfSources) => {
  const kept = createAnswerKeeper<Discovered>(KEPT_FOR_MS);
  const browsed = new Map<string, AnswerOf<'browse'>>();
  const studios = new Map<string, AnswerOf<'studios'>>();
  const charted = new Map<string, AnswerOf<'charts'>>();
  const books = new Map<string, AnswerOf<'bookShelves'>>();

  const steady: ShelfSources = {
    browse: (browsing) =>
      keepLastGood(browsed, JSON.stringify(browsing), () => sources.browse(browsing)),
    studios: () => keepLastGood(studios, 'studios', () => sources.studios()),
    charts: (genre) => keepLastGood(charted, String(genre ?? 0), () => sources.charts(genre)),
    bookShelves: () => keepLastGood(books, 'books', () => sources.bookShelves()),
  };

  const narrowed = (
    may: { video: boolean; music: boolean },
    kinds: ReadonlySet<MediaRequestKind>,
  ): ShelvesAsked => ({
    video: may.video && VIDEO.some((kind) => kinds.has(kind)),
    music: may.music && MUSIC.some((kind) => kinds.has(kind)),
    books: may.video && BOOKS.some((kind) => kinds.has(kind)),
  });

  const keyOf = (asked: ShelvesAsked) =>
    [asked.video, asked.music, asked.books].map((one) => (one ? '1' : '0')).join('');

  return {
    read: (may: { video: boolean; music: boolean }, kinds: ReadonlySet<MediaRequestKind>) => {
      const asked = narrowed(may, kinds);

      return kept.keep(keyOf(asked), () => discoverShelves(steady, asked));
    },

    refresh: async (kinds: ReadonlySet<MediaRequestKind>): Promise<void> => {
      const everyWay = [
        { video: true, music: true },
        { video: true, music: false },
        { video: false, music: true },
      ].map((may) => narrowed(may, kinds));
      const distinct = [...new Map(everyWay.map((asked) => [keyOf(asked), asked])).values()];

      for (const asked of distinct.filter((one) => one.video || one.music || one.books)) {
        await kept.refresh(
          keyOf(asked),
          async () => (await troubleWatch.contain(() => discoverShelves(steady, asked))).value,
        );
      }
    },
  };
};

type DiscoveredShelves = ReturnType<typeof createDiscoveredShelves>;

export type { DiscoveredShelves };

export { createDiscoveredShelves };
