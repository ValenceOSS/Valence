import { requestedSongsOf } from '@ValenceServer/playlists/requestedSongsOf';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { PlaylistEntry } from '@ValenceContracts/schemas/Playlist';

/**
 * A playlist's entries with each missing song that somebody has an open request for marked as
 * requested, so it is not offered to be asked for again.
 *
 * @param entries - The playlist's entries.
 * @param requests - Every request, as the requests service last said.
 * @returns The entries, marked.
 */
const markRequestedSongs = (
  entries: readonly PlaylistEntry[],
  requests: readonly Pick<MediaRequest, 'kind' | 'state' | 'title' | 'artistName'>[],
): PlaylistEntry[] => {
  const isRequested = requestedSongsOf(requests);

  return entries.map((entry) =>
    entry.missing === null || !isRequested(entry.missing.artist, entry.missing.title)
      ? entry
      : { ...entry, missing: { ...entry.missing, isRequested: true } },
  );
};

export { markRequestedSongs };
