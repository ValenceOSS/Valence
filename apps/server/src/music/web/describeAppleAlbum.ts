import { appleEditorialNotesIn } from './appleEditorialNotesIn';
import { findAppleAlbum } from './findAppleAlbum';
import { findAppleAlbumByBarcode } from './findAppleAlbumByBarcode';
import type { AppleAlbumDetail } from './AppleAlbumDetailSchema';
import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicWeb } from './createMusicWeb';

const MARKED_YEAR = /^\s*[℗©](?:\s*\d{4})?\s*/u;

/**
 * What Apple Music says of an album that MusicBrainz does not: what its editors wrote about it, its
 * genre and the label it came out on. The album is found in the iTunes catalogue, which needs no
 * key, by its editions' barcodes where it can be and by its name and artist where it cannot, and
 * the notes come from its public page.
 *
 * @param web - The way out to the web.
 * @param album - What the album is called, who it is by, what type of release it is and its
 *   editions' barcodes.
 * @returns What Apple says of it, or nothing where Apple does not have it.
 */
const describeAppleAlbum = async (
  web: MusicWeb,
  album: {
    title: string;
    artistName: string;
    type?: ReleaseType | null;
    barcodes?: readonly string[];
  },
): Promise<AppleAlbumDetail | null> => {
  const found =
    (await findAppleAlbumByBarcode(web, album.barcodes ?? [], album.title, album.type ?? null)) ??
    (await findAppleAlbum(web, album));

  if (found === null) {
    return null;
  }

  const page = found.link === null ? null : await web.text(found.link.split('?')[0] ?? found.link);
  const label = found.copyright?.replace(MARKED_YEAR, '').trim() ?? '';

  return {
    notes: page === null ? null : appleEditorialNotesIn(page),
    genre: found.genre,
    label: label === '' ? null : label,
  };
};

export type { AppleAlbumDetail };

export { describeAppleAlbum };
