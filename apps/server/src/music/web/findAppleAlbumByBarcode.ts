import { z } from 'zod';
import { nameKey } from '@ValenceServer/music/nameKey';
import { appleAlbumTitleKey } from './appleAlbumTitleKey';
import { appleEditionRank } from './appleEditionRank';
import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { AppleAlbum } from './findAppleAlbum';
import type { MusicWeb } from './createMusicWeb';

const MOST_BARCODES = 10;

/**
 * An album title as Apple lists it, edition and all, set apart only from its case, its accents and
 * the way Apple marks a single or an EP.
 *
 * @param title - The title.
 * @returns What it is compared by.
 */
const appleTitleAsListed = (title: string): string =>
  nameKey(title.replace(/\s+-\s+(?:EP|Single)\s*$/i, ''));

const ListedSchema = z.object({
  results: z
    .array(
      z.object({
        wrapperType: z.string().catch(''),
        trackId: z.number().int().catch(0),
        collectionId: z.number().int().catch(0),
        collectionName: z.string().catch(''),
        collectionViewUrl: z.string().nullable().catch(null),
        artworkUrl100: z.string().nullable().catch(null),
        primaryGenreName: z.string().nullable().catch(null),
        copyright: z.string().nullable().catch(null),
        trackCount: z.number().int().nonnegative().catch(0),
        collectionExplicitness: z.string().catch(''),
      }),
    )
    .catch([]),
});

/**
 * Finds an album in the iTunes catalogue by the barcodes of its editions, with its songs, in one
 * lookup: exact where a search by name is a guess. Only an album called what it was asked for,
 * once editions are set aside, is taken, so a barcode MusicBrainz has wrong cannot bring the wrong
 * album; of those, the edition called exactly that, then the one marked like the release's type,
 * then the explicit one before the clean, then the one with the fewest songs, so the album itself
 * is shown before a deluxe edition.
 *
 * @param web - The way out to the web.
 * @param barcodes - The barcodes of the album's editions, the first edition first.
 * @param title - What the album is called.
 * @param type - What type of release it is, where known.
 * @returns Its catalogue entry, and the lookup's answer where that holds every one of its songs,
 *   or nothing where no edition was found by its barcode.
 */
const findAppleAlbumByBarcode = async (
  web: Pick<MusicWeb, 'json'>,
  barcodes: readonly string[],
  title: string,
  type: ReleaseType | null = null,
): Promise<{ album: AppleAlbum; songs: JsonValue | null } | null> => {
  const asked = barcodes.filter((barcode) => /^\d{8,14}$/u.test(barcode)).slice(0, MOST_BARCODES);

  if (asked.length === 0) {
    return null;
  }

  const answer = await web.json(
    `https://itunes.apple.com/lookup?upc=${asked.join(',')}&entity=song&limit=200`,
  );
  const listed = ListedSchema.safeParse(answer);
  const results = listed.success ? listed.data.results : [];
  const found = results
    .filter(
      (one) =>
        one.wrapperType === 'collection' &&
        appleAlbumTitleKey(one.collectionName) === appleAlbumTitleKey(title),
    )
    .toSorted(
      (one, other) =>
        Number(appleTitleAsListed(other.collectionName) === appleTitleAsListed(title)) -
          Number(appleTitleAsListed(one.collectionName) === appleTitleAsListed(title)) ||
        appleEditionRank(one.collectionName, type) - appleEditionRank(other.collectionName, type) ||
        Number(one.collectionExplicitness === 'cleaned') -
          Number(other.collectionExplicitness === 'cleaned') ||
        one.trackCount - other.trackCount,
    )
    .at(0);

  if (found === undefined) {
    return null;
  }

  const songs = new Set(
    results
      .filter((one) => one.wrapperType === 'track' && one.collectionId === found.collectionId)
      .map((one) => one.trackId),
  ).size;

  return {
    album: {
      id: found.collectionId,
      link: found.collectionViewUrl,
      artworkUrl: found.artworkUrl100,
      genre: found.primaryGenreName,
      copyright: found.copyright,
    },
    songs: songs >= found.trackCount && songs > 0 ? answer : null,
  };
};

export { findAppleAlbumByBarcode };
