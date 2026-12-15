import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { SHOWCASE_FILMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_FILMS';
import { SHOWCASE_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_LIBRARY';

const ASKERS = ['Marques', 'Sam', 'Alex'] as const;

const SHOWCASE_REQUESTS: MediaRequest[] = SHOWCASE_FILMS.filter((_, at) => at % 3 !== 0).map(
  (film, at) => ({
    id: `00000000-0000-4000-8000-0000000006${at.toString().padStart(2, '0')}`,
    kind: 'film',
    tmdbId: null,
    musicBrainzId: null,
    openLibraryId: null,
    title: film.title,
    artistName: null,
    year: film.year,
    overview: null,
    posterUrl: `${film.artwork?.poster ?? ''}-w342.webp`,
    libraryId: SHOWCASE_LIBRARY.id,
    profileId: null,
    profileName: null,
    isPickedByHand: false,
    state: at % 2 === 0 ? 'wanted' : 'downloading',
    problem: null,
    problemCode: null,
    approval: 'approved',
    refusedBecause: null,
    requestedBy: {
      id: ASKERS[at % ASKERS.length] ?? 'Marques',
      name: ASKERS[at % ASKERS.length] ?? 'Marques',
    },
    alsoAskedBy: [],
    origin: 'asked',
    isFollowed: false,
    profileAsk: null,
    seasons: null,
    followsNewSeasons: false,
    releaseTypes: null,
    releaseDate: null,
    releaseDates: { theatrical: null, digital: null, physical: null },
    items: [],
    mediaId: null,
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-10T00:00:00.000Z',
  }),
);

export { SHOWCASE_REQUESTS };
