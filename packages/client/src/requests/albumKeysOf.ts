import type { MissingSongToAsk } from '@ValenceClient/requests/MissingSongToAsk';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

/**
 * The albums some of the songs offered are on, as when those could not be asked for on their own.
 *
 * @param songs - The songs offered.
 * @param picked - The ones whose albums are wanted.
 * @returns The keys of their albums.
 */
const albumKeysOf = (
  songs: readonly MissingSongToAsk[],
  picked: readonly PlaylistMissingSong[],
): ReadonlySet<string> =>
  new Set(songs.filter((one) => picked.includes(one.song)).map((one) => one.albumKey));

export { albumKeysOf };
