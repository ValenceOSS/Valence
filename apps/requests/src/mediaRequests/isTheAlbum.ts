import { albumsInRelease } from '@ValenceRequests/mediaRequests/albumsInRelease';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';

/**
 * Whether a release fetched for a song is the album the song was asked from, rather than the
 * song's single or another release holding it, so the song's place on the album says which of its
 * tracks the song is.
 *
 * @param request - The song asked for and the album it is on.
 * @param release - The release's whole name.
 * @returns Whether the release names the album.
 */
const isTheAlbum = (
  request: Pick<MediaRequestRecord, 'title' | 'artistName' | 'aliases' | 'song'>,
  release: string,
): boolean => {
  const album = request.song?.album ?? null;

  return (
    album !== null && albumsInRelease(request, [{ id: album, title: album }], release).length > 0
  );
};

export { isTheAlbum };
