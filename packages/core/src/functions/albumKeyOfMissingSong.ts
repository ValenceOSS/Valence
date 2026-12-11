import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

/**
 * The key a playlist's missing song's album is grouped under where the albums to request are
 * listed, alike on the server and in the apps: the release it was named on where the service
 * said, and otherwise its artist and its album, or its own title where no album was named.
 *
 * @param song - The missing song.
 * @returns Its album's key.
 */
const albumKeyOfMissingSong = (song: PlaylistMissingSong): string =>
  song.releaseId ?? `${song.artist.toLowerCase()}\u0000${(song.album ?? song.title).toLowerCase()}`;

export { albumKeyOfMissingSong };
