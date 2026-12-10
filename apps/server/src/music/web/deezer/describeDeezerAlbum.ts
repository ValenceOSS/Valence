import { z } from 'zod';
import { webAlbumTitleKey } from '@ValenceServer/music/web/webAlbumTitleKey';
import { webNameKey } from '@ValenceServer/music/web/webNameKey';
import { splitArtists } from '@ValenceServer/music/splitArtists';
import { deezerPreviewUrl } from './deezerPreviewUrl';
import type { CatalogueTrack } from '@ValenceContracts/schemas/CatalogueTitle';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const MOST_BARCODES = 3;

const AlbumSchema = z.object({ id: z.number().int().positive(), title: z.string().catch('') });

const SearchedSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int().positive(),
        title: z.string().catch(''),
        artist: z.object({ name: z.string().catch('') }).catch({ name: '' }),
      }),
    )
    .catch([]),
});

const TracksSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int().positive(),
        title: z.string().catch(''),
        duration: z.number().nonnegative().nullable().catch(null),
        track_position: z.number().int().nonnegative().catch(0),
        disk_number: z.number().int().positive().catch(1),
        preview: z.string().catch(''),
      }),
    )
    .catch([]),
});

type DeezerAlbumDetail = { tracks: CatalogueTrack[] };

/**
 * The songs on an album as Deezer lists them, in order, disc by disc, each with how long it runs and
 * where its short preview plays from through this server, where Deezer has one. The album is found
 * by its editions' barcodes where it can be, taking only one called what was asked for, and by
 * searching its title and artist where it cannot, taking only one by the same artist or the artist
 * credited first, so a cover or a tribute by somebody else is never taken.
 *
 * @param web - The way out to the web.
 * @param album - What the album is called, who it is by, and its editions' barcodes.
 * @returns Its songs, or nothing where Deezer does not have it.
 */
const describeDeezerAlbum = async (
  web: MusicWeb,
  album: { title: string; artistName: string; barcodes: readonly string[] },
): Promise<DeezerAlbumDetail | null> => {
  const wanted = webAlbumTitleKey(album.title);
  const credited = new Set(
    [album.artistName, ...splitArtists([album.artistName], 'ampersandsAndCommas').slice(0, 1)].map(
      webNameKey,
    ),
  );
  let albumId: number | undefined;

  for (const barcode of album.barcodes
    .filter((one) => /^\d{8,14}$/u.test(one))
    .slice(0, MOST_BARCODES)) {
    const found = AlbumSchema.safeParse(
      await web.json(`https://api.deezer.com/album/upc:${barcode}`),
    );

    if (found.success && webAlbumTitleKey(found.data.title) === wanted) {
      albumId = found.data.id;

      break;
    }
  }

  if (albumId === undefined) {
    const searched = SearchedSchema.safeParse(
      await web.json(
        `https://api.deezer.com/search/album?q=${encodeURIComponent(`${album.artistName} ${album.title}`)}&limit=10`,
      ),
    );

    albumId = (searched.success ? searched.data.data : []).find(
      (one) => webAlbumTitleKey(one.title) === wanted && credited.has(webNameKey(one.artist.name)),
    )?.id;
  }

  if (albumId === undefined) {
    return null;
  }

  const listed = TracksSchema.safeParse(
    await web.json(`https://api.deezer.com/album/${albumId.toString()}/tracks?limit=200`),
  );
  const tracks = listed.success ? listed.data.data : [];

  return tracks.length === 0
    ? null
    : {
        tracks: tracks
          .map((one, at) => ({
            disc: one.disk_number,
            number: one.track_position === 0 ? at + 1 : one.track_position,
            title: one.title,
            seconds: one.duration,
            previewUrl: one.preview === '' ? null : deezerPreviewUrl(one.id),
          }))
          .toSorted((left, right) => left.disc - right.disc || left.number - right.number),
      };
};

export type { DeezerAlbumDetail };

export { describeDeezerAlbum };
