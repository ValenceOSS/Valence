import type { QueueSource } from '@ValenceClient/music/playQueue';
import type { MusicPlayedFrom } from '@ValenceContracts/schemas/MusicPlayedFrom';
import type { MusicTrack } from '@ValenceContracts/schemas/Music';

/**
 * Where somebody started what is playing, as far as what they played lately is concerned: the
 * album, artist, playlist or mix they played, or their liked songs. A song found by searching
 * counts as its album, the one place to go back to it. All the songs in the library, a radio
 * started from a song or a page, and anything without a source count as nowhere, so letting the
 * whole library play does not fill what was played lately with every album it passes through.
 *
 * @param source - What the queue was started from.
 * @param current - The song playing.
 * @returns Where it was played from, or nothing where it counts as nowhere.
 */
const playedFromOf = (
  source: QueueSource | null,
  current: Pick<MusicTrack, 'album'>,
): MusicPlayedFrom | null => {
  if (source === null) {
    return null;
  }

  if (source.kind === 'liked') {
    return { kind: 'liked', id: null };
  }

  if (source.kind === 'search') {
    return { kind: 'album', id: current.album.id };
  }

  if (source.id === null) {
    return null;
  }

  if (source.kind === 'album' || source.kind === 'artist' || source.kind === 'playlist') {
    return { kind: source.kind, id: source.id };
  }

  return source.isMix === true ? { kind: 'mix', id: source.id } : null;
};

export { playedFromOf };
