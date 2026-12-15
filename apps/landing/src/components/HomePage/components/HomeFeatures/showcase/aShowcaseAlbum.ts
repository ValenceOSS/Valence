import type { MusicAlbum } from '@ValenceContracts/schemas/Music';
import { SHOWCASE_MUSIC_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_MUSIC_LIBRARY';

/**
 * An album in the landing's still music library, its cover served from the landing under the
 * address the app reads covers from.
 *
 * @param serial - Which album it is, to keep each id apart.
 * @param title - What it is called.
 * @param artist - Who made it.
 * @param year - When it came out.
 * @param genre - What kind of music it is.
 * @param trackCount - How many songs are on it.
 * @param artistSerial - Which artist made it, where one made another album here too.
 * @returns The album.
 */
const aShowcaseAlbum = (
  serial: number,
  title: string,
  artist: string,
  year: number,
  genre: string,
  trackCount: number,
  artistSerial = serial,
): MusicAlbum => ({
  id: `00000000-0000-4000-8000-0000000001${serial.toString().padStart(2, '0')}`,
  libraryId: SHOWCASE_MUSIC_LIBRARY.id,
  title,
  artist: {
    id: `00000000-0000-4000-8000-0000000002${artistSerial.toString().padStart(2, '0')}`,
    name: artist,
    pictureUrl: null,
  },
  year,
  genres: [genre],
  hasArtwork: true,
  isCompilation: false,
  trackCount,
  durationSeconds: trackCount * 225,
  sizeBytes: trackCount * 32_000_000,
  isExplicit: false,
  addedAt: `2026-12-${(28 - serial).toString().padStart(2, '0')}T00:00:00.000Z`,
});

export { aShowcaseAlbum };
