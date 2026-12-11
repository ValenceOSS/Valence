import { z } from 'zod';
import { findNamedOnMusicBrainz } from '@ValenceServer/requests/musicBrainz/findNamedOnMusicBrainz';
import { baseTitleOf } from '@ValenceServer/requests/musicBrainz/baseTitleOf';
import { tidyAlbumTitle } from '@ValenceServer/music/web/tidyAlbumTitle';
import type { MusicCatalogueKind } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicWeb } from '@ValenceServer/music/web/createMusicWeb';

const ARTIST = 'artist:';

const ARTIST_ID = 'artistid:';

const LookupSchema = z.object({
  results: z
    .array(z.object({ collectionName: z.string().optional(), artistName: z.string().optional() }))
    .catch([]),
});

/**
 * Finds something from Apple's charts in MusicBrainz, which is what a request is made by: an artist
 * by the name they were charted under, and an album by the title and artist Apple's catalogue gives
 * for it — and, where MusicBrainz knows no album by that title, by the title without what one edition
 * adds, since Apple names "Christmas (Deluxe 10th Anniversary Edition)" what MusicBrainz files under
 * "Christmas".
 *
 * @param web - The way out to the web.
 * @param kind - Whether it is an artist or an album.
 * @param appleId - What it was charted under, after the prefix: an album's Apple id, `artistid:` and
 *   an artist's Apple id, or `artist:` and the artist's name.
 * @param told - An album's title and artist where its chart gave them already, so Apple is not
 *   asked for them again.
 * @returns Its MusicBrainz id, or null where it was not found surely.
 */
const findAppleOnMusicBrainz = async (
  web: MusicWeb,
  kind: MusicCatalogueKind,
  appleId: string,
  told: { title: string; artist: string } | null = null,
): Promise<string | null> => {
  if (appleId.startsWith(ARTIST_ID)) {
    const read = LookupSchema.safeParse(
      await web.json(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(appleId.slice(ARTIST_ID.length))}`,
      ),
    );
    const name = read.success ? read.data.results[0]?.artistName : undefined;

    return name === undefined ? null : findNamedOnMusicBrainz(web, 'artist', name, null);
  }

  if (appleId.startsWith(ARTIST)) {
    return findNamedOnMusicBrainz(web, 'artist', appleId.slice(ARTIST.length), null);
  }

  const read =
    told === null
      ? LookupSchema.safeParse(
          await web.json(`https://itunes.apple.com/lookup?id=${encodeURIComponent(appleId)}`),
        )
      : null;
  const album =
    told === null
      ? read?.success === true
        ? read.data.results[0]
        : undefined
      : { collectionName: told.title, artistName: told.artist };

  if (album?.collectionName === undefined) {
    return null;
  }

  const artist = album.artistName ?? null;
  const named = await findNamedOnMusicBrainz(web, kind, album.collectionName, artist);
  const plain = baseTitleOf(tidyAlbumTitle(album.collectionName));

  return named !== null || plain === album.collectionName
    ? named
    : findNamedOnMusicBrainz(web, kind, plain, artist);
};

export { findAppleOnMusicBrainz };
