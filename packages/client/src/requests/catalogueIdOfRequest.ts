import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { audibleBookIdOf } from '@ValenceContracts/functions/audibleBookIdOf';

/**
 * The id a request's title has in the catalogue its kind comes from, as its page is opened by: a
 * book's Open Library number, or its Audible id where it was asked for by that, a book series'
 * Audible id, an artist's or album's MusicBrainz id — a
 * song's album's, as a song is opened on its album — or a film's or series' TMDB id.
 *
 * @param request - The request.
 * @returns The id, or an empty one where the request has none.
 */
const catalogueIdOfRequest = (
  request: Pick<
    MediaRequest,
    'kind' | 'tmdbId' | 'musicBrainzId' | 'openLibraryId' | 'asin' | 'seriesAsin' | 'song'
  >,
): string => {
  switch (request.kind) {
    case 'book':
      return (
        request.openLibraryId?.toString() ??
        (request.asin === undefined || request.asin === null ? '' : audibleBookIdOf(request.asin))
      );
    case 'bookSeries':
      return request.seriesAsin ?? '';
    case 'artist':
    case 'album':
      return request.musicBrainzId ?? '';
    case 'song':
      return request.song?.albumMusicBrainzId ?? '';
    case 'film':
    case 'series':
      return request.tmdbId?.toString() ?? '';
  }
};

export { catalogueIdOfRequest };
