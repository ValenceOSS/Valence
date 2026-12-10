import { z } from 'zod';
import { appleEditorialNotesIn } from './appleEditorialNotesIn';
import { findAppleAlbum } from './findAppleAlbum';
import { findAppleAlbumByBarcode } from './findAppleAlbumByBarcode';
import { previewAddressOf } from './previewAddressOf';
import type { AppleAlbumDetail } from './AppleAlbumDetailSchema';
import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';
import type { MusicWeb } from './createMusicWeb';

const SongsSchema = z.object({
  results: z
    .array(
      z.object({
        wrapperType: z.string().catch(''),
        kind: z.string().catch(''),
        collectionId: z.number().int().nullable().catch(null),
        discNumber: z.number().int().positive().catch(1),
        trackNumber: z.number().int().nonnegative().catch(0),
        trackName: z.string().catch(''),
        trackTimeMillis: z.number().nonnegative().nullable().catch(null),
        previewUrl: z.string().nullable().catch(null),
      }),
    )
    .catch([]),
});

const MARKED_YEAR = /^\s*[℗©](?:\s*\d{4})?\s*/u;

/**
 * What Apple Music says of an album that MusicBrainz does not: what its editors wrote about it,
 * its genre, the label it came out on and its songs in order, disc by disc, each with where its
 * short preview plays from through this server, where Apple has one. The songs and the rest
 * come from the iTunes catalogue and the notes from the album's public page, neither of which needs
 * a key. The album is found by its editions' barcodes where it can be, which also lists its songs,
 * and by its name and artist where it cannot.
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
  const byBarcode = await findAppleAlbumByBarcode(
    web,
    album.barcodes ?? [],
    album.title,
    album.type ?? null,
  );
  const found = byBarcode?.album ?? (await findAppleAlbum(web, album));

  if (found === null) {
    return null;
  }

  const [listed, page] = await Promise.all([
    byBarcode?.songs ??
      web.json(`https://itunes.apple.com/lookup?id=${found.id.toString()}&entity=song&limit=200`),
    found.link === null ? Promise.resolve(null) : web.text(found.link.split('?')[0] ?? found.link),
  ]);
  const songs = SongsSchema.safeParse(listed);
  const label = found.copyright?.replace(MARKED_YEAR, '').trim() ?? '';

  return {
    notes: page === null ? null : appleEditorialNotesIn(page),
    genre: found.genre,
    label: label === '' ? null : label,
    tracks: (songs.success ? songs.data.results : [])
      .filter(
        (one) =>
          one.wrapperType === 'track' &&
          one.kind === 'song' &&
          (one.collectionId === null || one.collectionId === found.id),
      )
      .map((one) => ({
        disc: one.discNumber,
        number: one.trackNumber,
        title: one.trackName,
        seconds: one.trackTimeMillis === null ? null : Math.round(one.trackTimeMillis / 1000),
        previewUrl: previewAddressOf(one.previewUrl),
      }))
      .filter(
        (one, at, all) =>
          all.findIndex((other) => other.disc === one.disc && other.number === one.number) === at,
      )
      .toSorted((left, right) => left.disc - right.disc || left.number - right.number),
  };
};

export type { AppleAlbumDetail };

export { describeAppleAlbum };
