import { z } from "zod";
import { findAppleArtist } from "@ValenceServer/music/web/findAppleArtist";
import { appleEditionRank } from "@ValenceServer/music/web/appleEditionRank";
import type { ReleaseType } from "@ValenceContracts/schemas/MediaRequest";
import { webAlbumTitleKey } from "@ValenceServer/music/web/webAlbumTitleKey";
import { webNameKey } from "@ValenceServer/music/web/webNameKey";
import { splitArtists } from "@ValenceServer/music/splitArtists";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const AlbumsSchema = z.object({
  results: z
    .array(
      z.object({
        wrapperType: z.string().catch(""),
        collectionId: z.number().int().catch(0),
        collectionName: z.string().catch(""),
        artistName: z.string().catch(""),
        collectionViewUrl: z.string().nullable().catch(null),
        artworkUrl100: z.string().nullable().catch(null),
        primaryGenreName: z.string().nullable().catch(null),
        copyright: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

type AppleAlbum = {
  id: number;
  link: string | null;
  artworkUrl: string | null;
  genre: string | null;
  copyright: string | null;
};

/**
 * Finds an album in the iTunes catalogue, which needs no key.
 *
 * Its title and artist are searched for together first, which finds most albums in one request,
 * taking only one by the same artist, or the artist credited first, so a cover or a tribute by
 * somebody else is never taken. Where that finds nothing, the artist is found first and only
 * their own albums are looked through. Either way the album is taken only where its title is the
 * same once years and editions are set aside: one marked the way its type is first, so a single
 * named after its album does not take the album's cover, and one with a cover before one without.
 *
 * @param web - The way out to the web.
 * @param album - What the album is called, who it is by and, where known, what type of release.
 * @param appleArtistId - The artist's Apple id, where Apple has already said it, which lists their
 *   albums without searching for anything.
 * @returns Its catalogue id, its Apple Music page, its cover, genre and copyright line, or nothing
 *   where it was not found.
 */
const findAppleAlbum = async (
  web: MusicWeb,
  album: { title: string; artistName: string; type?: ReleaseType | null },
  appleArtistId: string | null = null,
): Promise<AppleAlbum | null> => {
  const wanted = webAlbumTitleKey(album.title);
  const pick = (listed: JsonValue | null) => {
    const read = AlbumsSchema.safeParse(listed);

    return (read.success ? read.data.results : [])
      .filter(
        (one) =>
          one.wrapperType === "collection" && webAlbumTitleKey(one.collectionName) === wanted,
      )
      .toSorted(
        (one, other) =>
          appleEditionRank(one.collectionName, album.type) -
            appleEditionRank(other.collectionName, album.type) ||
          Number(other.artworkUrl100 !== null) - Number(one.artworkUrl100 !== null),
      );
  };
  const credited = new Set(
    [album.artistName, ...splitArtists([album.artistName], "ampersandsAndCommas").slice(0, 1)].map(
      webNameKey,
    ),
  );
  const searched =
    appleArtistId === null
      ? pick(
          await web.json(
            `https://itunes.apple.com/search?term=${encodeURIComponent(`${album.artistName} ${album.title}`)}&entity=album&limit=25`,
          ),
        ).find((one) => credited.has(webNameKey(one.artistName)))
      : undefined;
  const artistId =
    searched === undefined
      ? (appleArtistId ?? (await findAppleArtist(web, album.artistName, true))?.id.toString())
      : undefined;
  const found =
    searched ??
    (artistId === undefined
      ? undefined
      : pick(
          await web.json(
            `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=album&limit=200`,
          ),
        ).at(0));

  return found === undefined
    ? null
    : {
        id: found.collectionId,
        link: found.collectionViewUrl,
        artworkUrl: found.artworkUrl100,
        genre: found.primaryGenreName,
        copyright: found.copyright,
      };
};

export type { AppleAlbum };

export { findAppleAlbum };
