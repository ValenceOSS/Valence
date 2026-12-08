import { chartedTitles } from '@ValenceServer/requests/catalogue/chartedTitles';
import type { UnstoodTitle } from '@ValenceServer/requests/catalogue/UnstoodTitle';
import type {
  CatalogueBrowsing,
  CatalogueMatch,
  CataloguePaged,
} from '@ValenceServer/library/MetadataProvider';
import type { OpenLibraryBook } from '@ValenceServer/requests/openLibrary/OpenLibraryBook';
import type { OpenLibraryShelf } from '@ValenceServer/requests/openLibrary/readOpenLibraryShelves';
import type { MusicCharts } from '@ValenceServer/requests/catalogue/MusicCharts';
import type {
  CatalogueBrowse,
  CatalogueList,
  CatalogueStudio,
} from '@ValenceContracts/schemas/CatalogueTitle';
import { say } from '@ValenceI18n/say';

type UnstoodShelf = {
  id: string;
  title: string;
  titles: UnstoodTitle[];
  browse: CatalogueBrowse | null;
};

type ShelfSources = {
  browse: (browsing: CatalogueBrowsing) => Promise<CataloguePaged>;
  studios: () => Promise<CatalogueStudio[]>;
  charts: (genre?: number, country?: string) => Promise<MusicCharts>;
  bookShelves: () => Promise<OpenLibraryShelf[]>;
};

const ON_A_SHELF = 20;

const VIDEO_SHELVES: readonly {
  id: string;
  title: string;
  list: CatalogueList;
  kind: 'tv' | 'movie';
}[] = [
  {
    id: 'trending-films',
    title: say('server.catalogue.discoverShelves.trendingFilms'),
    list: 'trending',
    kind: 'movie',
  },
  {
    id: 'trending-series',
    title: say('server.catalogue.discoverShelves.trendingSeries'),
    list: 'trending',
    kind: 'tv',
  },
  {
    id: 'popular-films',
    title: say('server.catalogue.discoverShelves.popularFilms'),
    list: 'popular',
    kind: 'movie',
  },
  {
    id: 'popular-series',
    title: say('server.catalogue.discoverShelves.popularSeries'),
    list: 'popular',
    kind: 'tv',
  },
  {
    id: 'coming-films',
    title: say('server.catalogue.discoverShelves.comingSoon'),
    list: 'upcoming',
    kind: 'movie',
  },
  {
    id: 'airing-series',
    title: say('server.catalogue.discoverShelves.onTheAir'),
    list: 'upcoming',
    kind: 'tv',
  },
];

/**
 * A book Open Library listed, as a title to ask for. It goes by its Open Library number, and says
 * who wrote it where a title says who made it.
 *
 * @param book - What Open Library listed.
 * @returns It as a title.
 */
const bookAsTitle = (book: OpenLibraryBook): UnstoodTitle => ({
  kind: 'book',
  id: book.openLibraryId.toString(),
  title: book.title,
  subtitle: book.author,
  year: book.year,
  overview: null,
  posterUrl: book.coverUrl,
});

/**
 * A film or series the catalogue listed, as a title to ask for.
 *
 * @param match - What the catalogue listed.
 * @returns It as a title.
 */
const titleOf = (match: CatalogueMatch): UnstoodTitle => ({
  kind: match.kind === 'movie' ? 'film' : 'series',
  id: match.externalId,
  title: match.title,
  subtitle: null,
  year: match.year,
  overview: match.overview,
  posterUrl: match.posterUrl,
});

/**
 * The shelves of things to ask for: films and series trending, popular and coming from the
 * catalogue for somebody who may ask for them, and the albums and artists most listened to for
 * somebody who may ask for music, and what is being read and the best known of a few subjects for
 * somebody who may ask for books. A shelf with nothing on it is left out.
 *
 * @param sources - Where each shelf is read from.
 * @param may - What the viewer may ask for.
 * @returns The shelves, in the order they are shown, and the studios to browse by.
 */
const discoverShelves = async (
  sources: ShelfSources,
  may: { video: boolean; music: boolean; books: boolean },
): Promise<{ shelves: UnstoodShelf[]; studios: CatalogueStudio[] }> => {
  const [video, studios, charts, bookShelves] = await Promise.all([
    may.video
      ? Promise.all(
          VIDEO_SHELVES.map(async (shelf) => ({
            id: shelf.id,
            title: shelf.title,
            titles: (
              await sources.browse({ list: shelf.list, kind: shelf.kind, page: 1, studio: null })
            ).matches.map(titleOf),
            browse: {
              kind: shelf.kind === 'movie' ? ('film' as const) : ('series' as const),
              list: shelf.list,
              studio: null,
            },
          })),
        )
      : Promise.resolve([]),
    may.video ? sources.studios() : Promise.resolve([]),
    may.music ? sources.charts() : Promise.resolve({ albums: [], artists: [] }),
    may.books ? sources.bookShelves() : Promise.resolve([]),
  ]);

  const shelves = [
    ...video,
    {
      id: 'popular-albums',
      title: say('server.catalogue.discoverShelves.popularAlbums'),
      browse: null,
      titles: chartedTitles(charts, 'album').slice(0, ON_A_SHELF),
    },
    {
      id: 'popular-artists',
      title: say('server.catalogue.discoverShelves.popularArtists'),
      browse: null,
      titles: chartedTitles(charts, 'artist').slice(0, ON_A_SHELF),
    },
    ...bookShelves.map((shelf) => ({
      id: shelf.id,
      title: shelf.title,
      browse: null,
      titles: shelf.books.map(bookAsTitle),
    })),
  ].filter((shelf) => shelf.titles.length > 0);

  return { shelves, studios };
};

export type { ShelfSources, UnstoodShelf };

export { bookAsTitle, discoverShelves };
