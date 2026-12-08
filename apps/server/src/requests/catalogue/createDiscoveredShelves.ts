import { createAnswerKeeper } from '@ValenceServer/sources/createAnswerKeeper';
import { troubleWatch } from '@ValenceServer/sources/troubleWatch';
import { discoverShelves } from '@ValenceServer/requests/catalogue/discoverShelves';
import type { ShelfSources } from '@ValenceServer/requests/catalogue/discoverShelves';
import type { MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';

type ShelvesAsked = { video: boolean; music: boolean; books: boolean };

type Discovered = Awaited<ReturnType<typeof discoverShelves>>;

const KEPT_FOR_MS = 30 * 60 * 1000;

const MUSIC: readonly MediaRequestKind[] = ['album', 'artist'];

const BOOKS: readonly MediaRequestKind[] = ['book', 'bookSeries'];

/**
 * The shelves the Discover page opens on, kept for half an hour and refreshed before they run out,
 * so the page answers from what is kept rather than waiting on the catalogues it is drawn from.
 *
 * Only the shelves somebody could ask from are read: music charts where the server takes requests
 * for music, and books where it takes them for books, since every title on a shelf nobody can ask
 * for would be left out anyway, and the catalogue of books is the slowest of them to answer.
 *
 * A refresh where one of the catalogues was failing keeps the shelves it had; where it had none, as
 * just after starting, it keeps what the others gave, so nobody waits on the failing one, and the
 * next refresh fills in what is missing.
 *
 * @param sources - Where the shelves are read from.
 * @returns How to read the shelves for what somebody may ask for, and how to refresh every set of
 *   them the server could be asked for.
 */
const createDiscoveredShelves = (sources: ShelfSources) => {
  const kept = createAnswerKeeper<Discovered>(KEPT_FOR_MS);

  const narrowed = (
    may: { video: boolean; music: boolean },
    kinds: ReadonlySet<MediaRequestKind>,
  ): ShelvesAsked => ({
    video: may.video,
    music: may.music && MUSIC.some((kind) => kinds.has(kind)),
    books: may.video && BOOKS.some((kind) => kinds.has(kind)),
  });

  const keyOf = (asked: ShelvesAsked) =>
    [asked.video, asked.music, asked.books].map((one) => (one ? '1' : '0')).join('');

  return {
    read: (may: { video: boolean; music: boolean }, kinds: ReadonlySet<MediaRequestKind>) => {
      const asked = narrowed(may, kinds);

      return kept.keep(keyOf(asked), () => discoverShelves(sources, asked));
    },

    refresh: async (kinds: ReadonlySet<MediaRequestKind>): Promise<void> => {
      const everyWay = [
        { video: true, music: true },
        { video: true, music: false },
        { video: false, music: true },
      ].map((may) => narrowed(may, kinds));
      const distinct = [...new Map(everyWay.map((asked) => [keyOf(asked), asked])).values()];

      for (const asked of distinct.filter((one) => one.video || one.music)) {
        const key = keyOf(asked);

        await kept.refresh(key, async () => {
          const { value, trouble } = await troubleWatch.contain(() =>
            discoverShelves(sources, asked),
          );

          if (trouble !== null && kept.holds(key)) {
            troubleWatch.report(trouble);
          }

          return value;
        });
      }
    },
  };
};

type DiscoveredShelves = ReturnType<typeof createDiscoveredShelves>;

export type { DiscoveredShelves };

export { createDiscoveredShelves };
