import { z } from 'zod';
import { findAppleArtist } from './findAppleArtist';
import { appleEditionRank } from './appleEditionRank';
import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import { appleAlbumTitleKey } from './appleAlbumTitleKey';
import type { MusicWeb } from './createMusicWeb';

const AlbumsSchema = z.object({
  results: z
    .array(
      z.object({
        wrapperType: z.string().catch(''),
        collectionId: z.number().int().catch(0),
        collectionName: z.string().catch(''),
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
 * The artist is found first and only their own albums are looked through, since a search by title
 * alone turns up covers, tributes and karaoke versions by other people. The album is then taken
 * only where its title is the same once years and editions are set aside: one marked the way its
 * type is first, so a single named after its album does not take the album's cover, and one with a
 * cover before one without.
 *
 * @param web - The way out to the web.
 * @param album - What the album is called, who it is by and, where known, what type of release.
 * @param appleArtistId - The artist's Apple id, where Apple has already said it, which lists their
 *   albums without searching for them first.
 * @returns Its catalogue id, its Apple Music page, its cover, genre and copyright line, or nothing
 *   where it was not found.
 */
const findAppleAlbum = async (
  web: MusicWeb,
  album: { title: string; artistName: string; type?: ReleaseType | null },
  appleArtistId: string | null = null,
): Promise<AppleAlbum | null> => {
  const artistId =
    appleArtistId ?? (await findAppleArtist(web, album.artistName, true))?.id.toString();

  if (artistId === undefined) {
    return null;
  }

  const listed = AlbumsSchema.safeParse(
    await web.json(
      `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=album&limit=200`,
    ),
  );
  const wanted = appleAlbumTitleKey(album.title);
  const found = (listed.success ? listed.data.results : [])
    .filter(
      (one) =>
        one.wrapperType === 'collection' && appleAlbumTitleKey(one.collectionName) === wanted,
    )
    .toSorted(
      (one, other) =>
        appleEditionRank(one.collectionName, album.type) -
          appleEditionRank(other.collectionName, album.type) ||
        Number(other.artworkUrl100 !== null) - Number(one.artworkUrl100 !== null),
    )
    .at(0);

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
