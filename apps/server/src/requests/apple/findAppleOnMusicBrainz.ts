import { z } from 'zod';
import { findNamedOnMusicBrainz } from '@ValenceServer/requests/musicBrainz/findNamedOnMusicBrainz';
import type { MusicRequestKind } from '@ValenceContracts/schemas/MediaRequest';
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
 * for it.
 *
 * @param web - The way out to the web.
 * @param kind - Whether it is an artist or an album.
 * @param appleId - What it was charted under, after the prefix: an album's Apple id, `artistid:` and
 *   an artist's Apple id, or `artist:` and the artist's name.
 * @returns Its MusicBrainz id, or null where it was not found surely.
 */
const findAppleOnMusicBrainz = async (
  web: MusicWeb,
  kind: MusicRequestKind,
  appleId: string,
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

  const read = LookupSchema.safeParse(
    await web.json(`https://itunes.apple.com/lookup?id=${encodeURIComponent(appleId)}`),
  );
  const album = read.success ? read.data.results[0] : undefined;

  return album?.collectionName === undefined
    ? null
    : findNamedOnMusicBrainz(web, kind, album.collectionName, album.artistName ?? null);
};

export { findAppleOnMusicBrainz };
