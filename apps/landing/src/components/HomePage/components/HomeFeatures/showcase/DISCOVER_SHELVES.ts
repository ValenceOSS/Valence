import type { CatalogueShelf } from '@ValenceContracts/schemas/CatalogueTitle';
import { showcaseTitle } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseTitle';

const DISCOVER_SHELVES: readonly CatalogueShelf[] = [
  {
    id: 'trending-series',
    title: 'Trending series',
    browse: null,
    titles: [
      showcaseTitle('series', 'Breaking Bad', 2008, '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg', 'library'),
      showcaseTitle(
        'series',
        'Stranger Things',
        2016,
        '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
        'requested',
      ),
      showcaseTitle(
        'series',
        'Game of Thrones',
        2011,
        '/1XS1oqL89opfnbLl8WnZY1O1uJx.jpg',
        'askable',
      ),
    ],
  },
  {
    id: 'popular-films',
    title: 'Popular films',
    browse: null,
    titles: [
      showcaseTitle('film', 'Oppenheimer', 2023, '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', 'askable'),
      showcaseTitle('film', 'Dune: Part Two', 2024, '/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg', 'library'),
      showcaseTitle('film', 'Parasite', 2019, '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg', 'requested'),
      showcaseTitle('film', 'Inception', 2010, '/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg', 'askable'),
    ],
  },
];

export { DISCOVER_SHELVES };
