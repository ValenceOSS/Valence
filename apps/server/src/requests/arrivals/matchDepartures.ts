import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';
import { heldNowAs } from '@ValenceServer/requests/arrivals/heldNowAs';
import { songKeyOf } from '@ValenceServer/requests/catalogue/songKeyOf';
import type { CatalogueLookup } from '@ValenceServer/requests/catalogue/CatalogueLookup';
import type { HeldKind } from '@ValenceServer/requests/arrivals/HeldKind';

type Departure = { request: MediaRequest; mediaId: string | null };

type MatchDeparturesOptions = {
  requests: readonly MediaRequest[];
  held: (kind: HeldKind, mediaIds: readonly string[]) => Promise<ReadonlySet<string>>;
  lookup: Pick<CatalogueLookup, 'films' | 'series' | 'albums' | 'songs'>;
};

/**
 * Which kind of thing in the library a request's item is: the film, the series, or the album.
 *
 * @param request - The request.
 * @returns The kind, or null for a book, which is not followed, and a song, which is followed by
 *   itself rather than by its album.
 */
const heldKindOf = (request: MediaRequest): HeldKind | null => {
  if (request.kind === 'song') {
    return null;
  }

  if (isMusicRequest(request.kind)) {
    return 'album';
  }

  return request.kind === 'film' || request.kind === 'series' ? request.kind : null;
};

/**
 * Every request whose item the library no longer holds under the id it arrived as: followed to the
 * item the library holds it as now, where a scan found it again under another, or let go where the
 * library holds it no more. A song is looked for itself, all at once, on any copy of its album, so
 * one taken out of an album that stays is let go too.
 *
 * @param requests - Every request.
 * @param held - Which of some films, series or albums the libraries still hold.
 * @param lookup - The libraries, looked into by catalogue ids.
 * @returns Each request whose item left, and what it is now, if anything.
 */
const matchDepartures = async ({
  requests,
  held,
  lookup,
}: MatchDeparturesOptions): Promise<Departure[]> => {
  const linked = requests.flatMap((request) => {
    const kind = heldKindOf(request);

    return kind === null || request.mediaId === null
      ? []
      : [{ request, kind, mediaId: request.mediaId }];
  });
  const kinds = [...new Set(linked.map((one) => one.kind))];
  const stillHeld = new Map(
    await Promise.all(
      kinds.map(
        async (kind) =>
          [
            kind,
            await held(
              kind,
              linked.filter((one) => one.kind === kind).map((one) => one.mediaId),
            ),
          ] as const,
      ),
    ),
  );
  const songs = requests.flatMap((request) =>
    request.kind !== 'song' ||
    request.mediaId === null ||
    request.song === null ||
    request.song === undefined
      ? []
      : [{ request, mediaId: request.mediaId, album: request.song.albumMusicBrainzId }],
  );
  const songsHeld =
    songs.length === 0
      ? new Map<string, { albumId: string }>()
      : await lookup.songs(
          songs.map(({ request, mediaId, album }) => ({
            releaseGroupId: album,
            title: request.title,
            albumId: mediaId,
          })),
        );
  const departed: Departure[] = songs.flatMap(({ request, mediaId, album }) => {
    const now = songsHeld.get(songKeyOf(album, request.title))?.albumId ?? null;

    return now === mediaId ? [] : [{ request, mediaId: now }];
  });

  for (const { request, kind, mediaId } of linked) {
    if (stillHeld.get(kind)?.has(mediaId) === true) {
      continue;
    }

    const now = await heldNowAs(request, lookup);

    if (now !== mediaId) {
      departed.push({ request, mediaId: now });
    }
  }

  return departed;
};

export type { Departure };

export { matchDepartures };
