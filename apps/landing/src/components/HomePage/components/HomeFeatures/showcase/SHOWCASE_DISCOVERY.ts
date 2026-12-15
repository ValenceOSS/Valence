import type { CatalogueDiscovery } from '@ValenceContracts/schemas/CatalogueTitle';
import { SHOWCASE_BOOKS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_BOOKS';
import { SHOWCASE_FILMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_FILMS';

const ASKABLE = { status: 'askable', mediaId: null, requestId: null, requestState: null } as const;

const SHOWCASE_DISCOVERY: CatalogueDiscovery = {
  shelves: [
    {
      id: 'trending-films',
      title: 'Trending films',
      browse: null,
      titles: SHOWCASE_FILMS.map((film, at) => ({
        kind: 'film',
        id: film.id,
        title: film.title,
        subtitle: null,
        year: film.year,
        overview: null,
        posterUrl: `${film.artwork?.poster ?? ''}-w342.webp`,
        standing:
          at % 3 === 0
            ? { status: 'library', mediaId: film.id, requestId: null, requestState: null }
            : ASKABLE,
      })),
    },
    {
      id: 'popular-books',
      title: 'Popular books',
      browse: null,
      titles: SHOWCASE_BOOKS.map((book) => ({
        kind: 'book',
        id: book.id,
        title: book.title,
        subtitle: book.authors?.[0] ?? null,
        year: book.year,
        overview: null,
        posterUrl: `/api/books/${book.id}/cover`,
        standing: ASKABLE,
      })),
    },
  ],
  studios: [],
};

export { SHOWCASE_DISCOVERY };
