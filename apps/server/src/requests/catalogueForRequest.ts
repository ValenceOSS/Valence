import { isBookRequest } from '@ValenceContracts/functions/isBookRequest';
import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import type { CourOrder } from '@ValenceContracts/schemas/Anime';
import type {
  MediaRequestKind,
  MusicCatalogueKind,
  RequestCatalogue,
  VideoRequestKind,
} from '@ValenceContracts/schemas/MediaRequest';
import type { SongAsked } from '@ValenceServer/requests/musicBrainz/describeSongForRequest';

type CatalogueSources = {
  describeForRequest: (
    tmdbId: number,
    kind: VideoRequestKind,
    courOrder?: CourOrder,
    asAnime?: boolean,
  ) => Promise<RequestCatalogue | null>;
  describeMusicForRequest: (
    musicBrainzId: string,
    kind: MusicCatalogueKind,
  ) => Promise<RequestCatalogue | null>;
  describeSongForRequest?: (asked: SongAsked) => Promise<RequestCatalogue | null>;
  describeBookForRequest: (openLibraryId: number) => Promise<RequestCatalogue | null>;
  describeAudiobookForRequest?: (asin: string) => Promise<RequestCatalogue | null>;
  describeBookSeriesForRequest?: (seriesAsin: string) => Promise<RequestCatalogue | null>;
};

/**
 * What the catalogue says of something asked for: TMDB of a film or a series, by its TMDB id,
 * MusicBrainz of an artist or an album, by its MusicBrainz id, and of a song by its recording and
 * album or by its name, Open Library of a book, by its Open
 * Library id — or Audible, of one asked for by its Audible id — and Audible of a book series, by its
 * Audible id. Anime's cours are worked out the way
 * the request asks, and a series is taken for anime where it is filed among the anime.
 *
 * @param sources - How each catalogue is asked.
 * @param asked - What was asked for, and the id its kind is found by.
 * @returns What the catalogue says, or null where it lacks the id, does not know it, or cannot be
 *   asked.
 */
const catalogueForRequest = (
  sources: CatalogueSources,
  asked: {
    kind: MediaRequestKind;
    tmdbId?: number | null | undefined;
    musicBrainzId?: string | null | undefined;
    openLibraryId?: number | null | undefined;
    asin?: string | null | undefined;
    seriesAsin?: string | null | undefined;
    albumMusicBrainzId?: string | null | undefined;
    named?: SongAsked['named'];
    song?: SongAsked['song'];
    courOrder?: CourOrder | null | undefined;
    asAnime?: boolean;
  },
): Promise<RequestCatalogue | null> => {
  if (asked.kind === 'bookSeries') {
    return asked.seriesAsin === undefined ||
      asked.seriesAsin === null ||
      sources.describeBookSeriesForRequest === undefined
      ? Promise.resolve(null)
      : sources.describeBookSeriesForRequest(asked.seriesAsin);
  }

  if (isBookRequest(asked.kind)) {
    if (asked.openLibraryId !== undefined && asked.openLibraryId !== null) {
      return sources.describeBookForRequest(asked.openLibraryId);
    }

    return asked.asin === undefined ||
      asked.asin === null ||
      sources.describeAudiobookForRequest === undefined
      ? Promise.resolve(null)
      : sources.describeAudiobookForRequest(asked.asin);
  }

  if (asked.kind === 'song') {
    return sources.describeSongForRequest === undefined
      ? Promise.resolve(null)
      : sources.describeSongForRequest(asked);
  }

  if (isMusicRequest(asked.kind)) {
    return asked.musicBrainzId === undefined || asked.musicBrainzId === null
      ? Promise.resolve(null)
      : sources.describeMusicForRequest(asked.musicBrainzId, asked.kind);
  }

  return asked.tmdbId === undefined || asked.tmdbId === null
    ? Promise.resolve(null)
    : sources.describeForRequest(
        asked.tmdbId,
        asked.kind,
        asked.courOrder ?? undefined,
        asked.asAnime ?? false,
      );
};

export type { CatalogueSources };

export { catalogueForRequest };
