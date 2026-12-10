import type { NamedSong } from '@ValenceServer/music/web/createSongPreviews';

/**
 * Where this server plays the preview of a song somebody does not have, found by its title and
 * artist, and its record where that is known.
 *
 * @param song - The song.
 * @returns The preview's address on this server.
 */
const namedPreviewUrl = (song: NamedSong): string =>
  `/api/music/catalogue/named-previews?${new URLSearchParams({
    title: song.title,
    artist: song.artist,
    ...(song.album === null ? {} : { album: song.album }),
  }).toString()}`;

export { namedPreviewUrl };
