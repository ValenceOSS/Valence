import { nameKey } from '@ValenceServer/music/nameKey';
import type { ImportedList } from '@ValenceServer/playlists/import/ImportedSong';

/**
 * The artist a playlist is most made of: whoever has the most of its songs, the earliest of them
 * where two have as many.
 *
 * @param list - The playlist's songs.
 * @returns The artist's name as the playlist first writes it, or nothing for an empty playlist.
 */
const leadArtistOf = (list: ImportedList): string | null => {
  const counted = new Map<string, { name: string; count: number }>();

  for (const song of list.songs) {
    const key = nameKey(song.artist);
    const held = counted.get(key) ?? { name: song.artist, count: 0 };

    counted.set(key, { name: held.name, count: held.count + 1 });
  }

  let lead: { name: string; count: number } | null = null;

  for (const one of counted.values()) {
    if (lead === null || one.count > lead.count) {
      lead = one;
    }
  }

  return lead?.name ?? null;
};

export { leadArtistOf };
