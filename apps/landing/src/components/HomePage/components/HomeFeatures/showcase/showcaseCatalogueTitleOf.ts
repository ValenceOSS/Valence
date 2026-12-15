import type { CatalogueTitleDetail } from '@ValenceContracts/schemas/CatalogueTitle';
import { SHOWCASE_DISCOVERY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_DISCOVERY';
import { SHOWCASE_STORIES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_STORIES';

/**
 * What the landing's still server knows of one title on its Explore shelves, told the way the
 * catalogue tells it.
 *
 * @param id - The title.
 * @returns The title in full, or null when no shelf holds it.
 */
const showcaseCatalogueTitleOf = (id: string): CatalogueTitleDetail | null => {
  const found = SHOWCASE_DISCOVERY.shelves
    .flatMap((shelf) => shelf.titles)
    .find((title) => title.id === id);

  if (found === undefined) {
    return null;
  }

  const story = SHOWCASE_STORIES[found.title];

  return {
    ...found,
    overview: story?.overview ?? null,
    musicBrainzId: null,
    backdropUrl: story === undefined ? null : `/api/media/${id}/image/backdrop`,
    logoUrl: null,
    genres: [...(story?.genres ?? [])],
    runtimeMinutes: null,
    cast: [],
    albums: [],
    authors: [],
    tracks: [],
    label: null,
    albumFacts: null,
    trailerKey: null,
    rating: story?.rating ?? null,
    episodesOnTheWay: [],
    isStillReading: false,
  };
};

export { showcaseCatalogueTitleOf };
