import { z } from 'zod';
import type { ImportedList } from '@ValenceServer/playlists/import/ImportedSong';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import { appleShelvesIn } from './appleShelvesIn';

const LINK = /music\.apple\.com\/([a-z]{2})\/playlist\/(?:[^/?#]+\/)?(pl\.[\w-]+)/i;

const SongSchema = z.object({
  title: z.string().min(1),
  artistName: z.string().min(1),
  tertiaryLinks: z.array(z.object({ title: z.string() })).catch([]),
});

const HeaderSchema = z.object({ title: z.string().min(1) });

/**
 * Reads the songs of a public Apple Music playlist from its link, through the playlist's own web
 * page, which needs no developer account.
 *
 * @param web - The way out to the web.
 * @param link - The playlist's link.
 * @returns The list, or null where it is not an Apple Music playlist's link or could not be read.
 */
const readApplePlaylist = async (web: MusicWeb, link: string): Promise<ImportedList | null> => {
  const found = LINK.exec(link);
  const country = found?.[1];
  const id = found?.[2];

  if (country === undefined || id === undefined) {
    return null;
  }

  const page = await web.text(
    `https://music.apple.com/${country.toLowerCase()}/playlist/${encodeURIComponent(id)}`,
  );

  if (page === null) {
    return null;
  }

  const shelves = appleShelvesIn(page);
  const header = HeaderSchema.safeParse(
    shelves.find((shelf) => shelf.kind === 'containerDetailHeaderLockup')?.items[0],
  );
  const listed = shelves.find((shelf) => shelf.kind === 'trackLockup')?.items ?? [];
  let skipped = 0;
  const songs = listed.flatMap((item) => {
    const song = SongSchema.safeParse(item);

    if (!song.success) {
      skipped += 1;

      return [];
    }

    const album = song.data.tertiaryLinks[0]?.title.replace(/ - (?:Single|EP)$/, '') ?? null;

    return [{ title: song.data.title, artist: song.data.artistName, album }];
  });

  return listed.length === 0
    ? null
    : { name: header.success ? header.data.title : null, songs, skipped };
};

export { readApplePlaylist };
