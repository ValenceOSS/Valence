import { z } from 'zod';
import type { EditorsShelf } from '@ValenceContracts/schemas/MusicEditors';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const ChartSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int(),
        title: z.string().min(1),
        link: z.string().url(),
        picture_xl: z.string().nullable().catch(null),
        user: z.object({ name: z.string() }).nullable().catch(null),
      }),
    )
    .catch([]),
});

/**
 * Reads the playlists most listened to on Deezer — nearly all made by its editors — as one row,
 * with no heading of its own, for whoever shows it to name.
 *
 * @param web - The way out to the web.
 * @param limit - How many playlists to read.
 * @returns The row, or nothing where Deezer gave none.
 */
const readDeezerEditorsShelf = async (
  web: MusicWeb,
  limit: number,
): Promise<EditorsShelf | null> => {
  const read = ChartSchema.safeParse(
    await web.json(`https://api.deezer.com/chart/0/playlists?limit=${limit.toString()}`),
  );
  const playlists = read.success
    ? read.data.data.map((one) => ({
        id: `deezer:${one.id.toString()}`,
        url: one.link,
        title: one.title,
        curator: one.user?.name ?? null,
        coverUrl: one.picture_xl,
        source: 'deezer' as const,
        leadArtist: null,
        chart: null,
      }))
    : [];

  return playlists.length === 0 ? null : { title: null, playlists };
};

export { readDeezerEditorsShelf };
