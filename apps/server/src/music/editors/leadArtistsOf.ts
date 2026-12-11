import { nameKey } from '@ValenceServer/music/nameKey';
import { splitArtists } from '@ValenceServer/music/splitArtists';
import type { ImportedList } from '@ValenceServer/playlists/import/ImportedSong';

/**
 * The artists a playlist is most made of, the one with the most of its songs first and the earliest
 * first where two have as many, each followed by the artist a joint credit such as "A & B" names
 * first, since a joint credit seldom has a photograph of its own.
 *
 * @param list - The playlist's songs.
 * @param most - How many of its artists to name.
 * @returns The artists' names as the playlist first writes them, none for an empty playlist.
 */
const leadArtistsOf = (list: ImportedList, most: number): string[] => {
  const counted = new Map<string, { name: string; count: number; at: number }>();

  list.songs.forEach((song, at) => {
    const key = nameKey(song.artist);
    const held = counted.get(key) ?? { name: song.artist, count: 0, at };

    counted.set(key, { ...held, count: held.count + 1 });
  });

  const named = [...counted.values()]
    .toSorted((one, other) => other.count - one.count || one.at - other.at)
    .slice(0, most)
    .flatMap(({ name }) => [name, splitArtists([name], 'ampersandsAndCommas')[0] ?? name]);

  return named.filter(
    (name, at) => named.findIndex((other) => nameKey(other) === nameKey(name)) === at,
  );
};

export { leadArtistsOf };
