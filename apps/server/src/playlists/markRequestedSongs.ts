import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import type { PlaylistEntry } from '@ValenceContracts/schemas/Playlist';

const CLOSED = new Set<MediaRequest['state']>(['refused', 'failed', 'available']);

/**
 * The key a song is known by across a playlist and the requests, however its artist and title are
 * spelled or punctuated.
 *
 * @param artist - Who it is by.
 * @param title - Its title.
 * @returns The key.
 */
const keyOf = (artist: string, title: string): string =>
  `${reduceTitle(artist)}/${reduceTitle(title)}`;

/**
 * A playlist's entries with each missing song that somebody has an open request for marked as
 * requested, matched by its artist and title, so it is not offered to be asked for again.
 *
 * @param entries - The playlist's entries.
 * @param requests - Every request, as the requests service last said.
 * @returns The entries, marked.
 */
const markRequestedSongs = (
  entries: readonly PlaylistEntry[],
  requests: readonly Pick<MediaRequest, 'kind' | 'state' | 'title' | 'artistName'>[],
): PlaylistEntry[] => {
  const requested = new Set(
    requests.flatMap((request) =>
      request.kind !== 'song' || CLOSED.has(request.state) || request.artistName === null
        ? []
        : [keyOf(request.artistName, request.title)],
    ),
  );

  return entries.map((entry) =>
    entry.missing === null || !requested.has(keyOf(entry.missing.artist, entry.missing.title))
      ? entry
      : { ...entry, missing: { ...entry.missing, isRequested: true } },
  );
};

export { markRequestedSongs };
