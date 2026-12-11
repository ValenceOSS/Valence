import { leadArtist } from '@ValenceServer/playlists/import/leadArtist';
import { titleCore } from '@ValenceServer/playlists/import/titleCore';

const LONGEST_KEY = 255;

/**
 * What a song is remembered by when somebody links it to a track by hand: its lead artist and the
 * heart of its title, in lower case, so the same song named a little differently in another playlist
 * finds the same track.
 *
 * @param song - The song, as a playlist names it.
 * @returns The key.
 */
const songLinkKeyOf = (song: { artist: string; title: string }): string =>
  `${leadArtist(song.artist)}\n${titleCore(song.title)}`.toLowerCase().slice(0, LONGEST_KEY);

export { songLinkKeyOf };
