import { reduceTitle } from '@ValenceCore/releases/reduceTitle';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';

const CLOSED = new Set<MediaRequest['state']>(['refused', 'failed', 'available']);

/**
 * The key a song is known by across the requests and wherever it is shown missing, however its
 * artist and title are spelled or punctuated.
 *
 * @param artist - Who it is by.
 * @param title - Its title.
 * @returns The key.
 */
const keyOf = (artist: string, title: string): string =>
  `${reduceTitle(artist)}/${reduceTitle(title)}`;

/**
 * Tells whether somebody has an open request for a song, matched by its artist and title, so a
 * missing song already asked for is not offered to be asked for again.
 *
 * @param requests - Every request, as the requests service last said.
 * @returns Whether a song by that artist and title is asked for.
 */
const requestedSongsOf = (
  requests: readonly Pick<MediaRequest, 'kind' | 'state' | 'title' | 'artistName'>[],
): ((artist: string, title: string) => boolean) => {
  const requested = new Set(
    requests.flatMap((request) =>
      request.kind !== 'song' || CLOSED.has(request.state) || request.artistName === null
        ? []
        : [keyOf(request.artistName, request.title)],
    ),
  );

  return (artist, title) => requested.has(keyOf(artist, title));
};

export { requestedSongsOf };
