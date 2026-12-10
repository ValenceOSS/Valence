import { appleArtworkAt } from '@ValenceServer/music/web/appleArtworkAt';
import { z } from 'zod';
import type { ImportedList } from '@ValenceServer/playlists/import/ImportedSong';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';
import { appleShelvesIn } from './appleShelvesIn';
import { secondsOf } from '@ValenceServer/playlists/import/secondsOf';
import { seconds } from '@ValenceServer/playlists/import/seconds';

const LINK = /music\.apple\.com\/([a-z]{2})\/playlist\/(?:[^/?#]+\/)?(pl\.[\w-]+)/i;

const SongIdSchema = z
  .object({
    kind: z.literal('song'),
    identifiers: z.object({ storeAdamID: z.string().regex(/^\d{1,15}$/u) }),
  })
  .nullable()
  .catch(null);

const SongSchema = z.object({
  title: z.string().min(1),
  contentDescriptor: SongIdSchema,
  duration: z.number().nullable().optional().catch(undefined),
  artistName: z.string().min(1),
  tertiaryLinks: z.array(z.object({ title: z.string() })).catch([]),
  artwork: z
    .object({ dictionary: z.object({ url: z.string().startsWith('https://') }) })
    .nullable()
    .catch(null),
  subtitleLinks: z
    .array(
      z.object({
        title: z.string(),
        segue: z.object({
          destination: z.object({
            contentDescriptor: z.object({
              kind: z.string(),
              identifiers: z.object({ storeAdamID: z.string() }),
            }),
          }),
        }),
      }),
    )
    .catch([]),
});

const COVER_EDGE = 1200;

const HeaderSchema = z.object({ title: z.string().min(1) });

/**
 * Reads the songs of a public Apple Music playlist from its link, through the playlist's own web
 * page, which needs no developer account, each with the cover of the record it is on, whether
 * that record is a single or an EP, which Apple marks on its name, the Apple ids of its artists,
 * its own Apple id in the playlist's store, which finds its preview, and its length.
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

    const listedAs = song.data.tertiaryLinks[0]?.title ?? null;
    const album = listedAs?.replace(/ - (?:Single|EP)$/, '') ?? null;
    const albumType: 'single' | 'ep' | null = listedAs?.endsWith(' - Single')
      ? 'single'
      : listedAs?.endsWith(' - EP')
        ? 'ep'
        : null;

    const artwork = song.data.artwork?.dictionary.url ?? null;

    return [
      {
        title: song.data.title,
        artist: song.data.artistName,
        album,
        ...(albumType === null ? {} : { albumType }),
        ...seconds(secondsOf(song.data.duration, 1000)),
        appleArtists: song.data.subtitleLinks.flatMap((link) =>
          link.segue.destination.contentDescriptor.kind === 'artist'
            ? [
                {
                  name: link.title,
                  id: link.segue.destination.contentDescriptor.identifiers.storeAdamID,
                },
              ]
            : [],
        ),
        ...(song.data.contentDescriptor === null
          ? {}
          : {
              appleSong: {
                id: song.data.contentDescriptor.identifiers.storeAdamID,
                store: country.toLowerCase(),
              },
            }),
        coverUrl:
          artwork === null
            ? null
            : appleArtworkAt(
                artwork.replace('{w}', '100').replace('{h}', '100').replace('{f}', 'jpg'),
                COVER_EDGE,
              ),
      },
    ];
  });

  return listed.length === 0
    ? null
    : { name: header.success ? header.data.title : null, songs, skipped };
};

export { readApplePlaylist };
