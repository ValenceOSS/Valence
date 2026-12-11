import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { heldAlbumsOf } from '@ValenceServer/requests/arrivals/heldAlbumsOf';
import { heldSongOf } from '@ValenceServer/requests/arrivals/heldSongOf';
import type {
  HeldInLibrary,
  MediaRequestKind,
  RequestCatalogue,
} from '@ValenceContracts/schemas/MediaRequest';
import type { CatalogueLookup } from '@ValenceServer/requests/catalogue/CatalogueLookup';

/**
 * What the libraries already hold of a music request, as the requests service is told it: a song
 * by its recording, and an artist's or an album's records by their albums.
 *
 * @param lookup - What the libraries hold.
 * @param kind - What the request is for.
 * @param catalogue - What it is for, as the catalogue describes it.
 * @returns What is held, or null for a request that is not for music.
 */
const heldMusicOf = async (
  lookup: Pick<CatalogueLookup, 'songs' | 'albumQualities'>,
  kind: MediaRequestKind,
  catalogue: Pick<RequestCatalogue, 'title' | 'song' | 'albums'>,
): Promise<HeldInLibrary | null> => {
  if (kind === 'song') {
    return heldSongOf(lookup, catalogue);
  }

  return isMusicRequest(kind) ? heldAlbumsOf(lookup, catalogue.albums) : null;
};

export { heldMusicOf };
