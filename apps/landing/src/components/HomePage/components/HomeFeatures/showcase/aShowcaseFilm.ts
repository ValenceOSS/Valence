import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import { SHOWCASE_LIBRARY } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_LIBRARY';

/**
 * A film in the landing's still library, its pictures served from the landing itself under the names
 * a server gives them.
 *
 * @param serial - Which entry it is, to keep each id apart.
 * @param slug - The name its pictures are kept under in `/showcase/films`.
 * @param title - What it is called.
 * @param year - When it came out.
 * @param hasBackdrop - Whether a wide picture is kept for it.
 * @returns The film.
 */
const aShowcaseFilm = (
  serial: number,
  slug: string,
  title: string,
  year: number,
  hasBackdrop = false,
): MediaSummary => ({
  id: `00000000-0000-4000-8000-${serial.toString().padStart(12, '0')}`,
  libraryId: SHOWCASE_LIBRARY.id,
  title,
  year,
  durationSeconds: 9000,
  width: 3840,
  height: 2160,
  videoCodec: 'hevc',
  videoRange: 'HDR10',
  addedAt: `2026-12-${(20 - serial).toString().padStart(2, '0')}T00:00:00.000Z`,
  hasPoster: true,
  hasBackdrop,
  hasLogo: false,
  seriesId: null,
  artwork: {
    poster: `/showcase/films/${slug}-poster`,
    ...(hasBackdrop
      ? {
          backdrop: `/showcase/films/${slug}-backdrop`,
          titleBackdrop: `/showcase/films/${slug}-backdrop`,
        }
      : {}),
  },
});

export { aShowcaseFilm };
