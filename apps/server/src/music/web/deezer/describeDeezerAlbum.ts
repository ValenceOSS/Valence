import { z } from "zod";
import { webAlbumTitleKey } from "@ValenceServer/music/web/webAlbumTitleKey";
import { webNameKey } from "@ValenceServer/music/web/webNameKey";
import { splitArtists } from "@ValenceServer/music/splitArtists";
import { deezerPreviewUrl } from "@ValenceServer/music/web/deezer/deezerPreviewUrl";
import type { CatalogueTrack } from "@ValenceContracts/schemas/CatalogueTitle";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const MOST_BARCODES = 3;

const AlbumSchema = z.object({ id: z.number().int().positive(), title: z.string().catch("") });

const FactsSchema = z.object({
  label: z.string().nullable().catch(null),
  genres: z
    .object({ data: z.array(z.object({ name: z.string().catch("") })).catch([]) })
    .catch({ data: [] }),
});

const SearchedSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int().positive(),
        title: z.string().catch(""),
        artist: z.object({ name: z.string().catch("") }).catch({ name: "" }),
      }),
    )
    .catch([]),
});

const TracksSchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().int().positive(),
        title: z.string().catch(""),
        duration: z.number().nonnegative().nullable().catch(null),
        track_position: z.number().int().nonnegative().catch(0),
        disk_number: z.number().int().positive().catch(1),
        preview: z.string().catch(""),
      }),
    )
    .catch([]),
});

type DeezerAlbumDetail = { tracks: CatalogueTrack[]; genres: string[]; label: string | null };

/**
 * The songs on an album as Deezer lists them, in order, disc by disc, each with how long it runs and
 * where its short preview plays from through this server, where Deezer has one, and the album's
 * genres and the label it came out on. The album is found
 * by searching its title and artist, taking only one by the same artist or the artist credited
 * first, so a cover or a tribute by somebody else is never taken, and by its editions' barcodes
 * where that finds nothing, read only then, taking only one called what was asked for.
 *
 * @param web - The way out to the web.
 * @param album - What the album is called, who it is by, and how to read its editions' barcodes.
 * @returns Its songs, genres and label, or nothing where Deezer does not have it.
 */
const describeDeezerAlbum = async (
  web: MusicWeb,
  album: { title: string; artistName: string; barcodes: () => Promise<readonly string[]> },
): Promise<DeezerAlbumDetail | null> => {
  const wanted = webAlbumTitleKey(album.title);
  const credited = new Set(
    [album.artistName, ...splitArtists([album.artistName], "ampersandsAndCommas").slice(0, 1)].map(
      webNameKey,
    ),
  );
  const searched = SearchedSchema.safeParse(
    await web.json(
      `https://api.deezer.com/search/album?q=${encodeURIComponent(`${album.artistName} ${album.title}`)}&limit=10`,
    ),
  );
  let albumId = (searched.success ? searched.data.data : []).find(
    (one) => webAlbumTitleKey(one.title) === wanted && credited.has(webNameKey(one.artist.name)),
  )?.id;

  for (const barcode of albumId === undefined
    ? (await album.barcodes()).filter((one) => /^\d{8,14}$/u.test(one)).slice(0, MOST_BARCODES)
    : []) {
    const found = AlbumSchema.safeParse(
      await web.json(`https://api.deezer.com/album/upc:${barcode}`),
    );

    if (found.success && webAlbumTitleKey(found.data.title) === wanted) {
      albumId = found.data.id;

      break;
    }
  }

  if (albumId === undefined) {
    return null;
  }

  const [listedAnswer, factsAnswer] = await Promise.all([
    web.json(`https://api.deezer.com/album/${albumId.toString()}/tracks?limit=200`),
    web.json(`https://api.deezer.com/album/${albumId.toString()}`),
  ]);
  const listed = TracksSchema.safeParse(listedAnswer);
  const facts = FactsSchema.safeParse(factsAnswer);
  const tracks = listed.success ? listed.data.data : [];
  const label = facts.success ? (facts.data.label?.trim() ?? "") : "";

  return tracks.length === 0
    ? null
    : {
        genres: facts.success
          ? facts.data.genres.data.map((genre) => genre.name).filter((name) => name !== "")
          : [],
        label: label === "" ? null : label,
        tracks: tracks
          .map((one, at) => ({
            disc: one.disk_number,
            number: one.track_position === 0 ? at + 1 : one.track_position,
            title: one.title,
            seconds: one.duration,
            previewUrl: one.preview === "" ? null : deezerPreviewUrl(one.id),
          }))
          .toSorted((left, right) => left.disc - right.disc || left.number - right.number),
      };
};

export type { DeezerAlbumDetail };

export { describeDeezerAlbum };
