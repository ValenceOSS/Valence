import { catalogueIdOfRequest } from '@ValenceClient/requests/catalogueIdOfRequest';
import type { MediaRequest, MediaRequestKind } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The catalogue title a request's page opens: the title itself, or for a song, its album.
 *
 * @param request - The request.
 * @returns The kind of title and its catalogue id, empty where it has none.
 */
const catalogueTitleOfRequest = (
  request: Pick<
    MediaRequest,
    'kind' | 'tmdbId' | 'musicBrainzId' | 'openLibraryId' | 'asin' | 'seriesAsin' | 'song'
  >,
): { kind: MediaRequestKind; id: string } => ({
  kind: request.kind === 'song' ? 'album' : request.kind,
  id: catalogueIdOfRequest(request),
});

export { catalogueTitleOfRequest };
