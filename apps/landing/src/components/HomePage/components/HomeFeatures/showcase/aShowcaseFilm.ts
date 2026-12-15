import type { ShowcaseFilm } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/ShowcaseFilm';

/**
 * A film for the landing's still library, with the TMDB pictures it is drawn with.
 *
 * @param serial - Which made-up library entry it is, to keep each id apart.
 * @param title - What it is called.
 * @param year - When it came out.
 * @param art - Its TMDB poster path, its backdrop path where it has one, and how far it is watched.
 * @returns The film.
 */
const aShowcaseFilm = (
  serial: number,
  title: string,
  year: number,
  art: { poster: string; backdrop?: string; watchedFraction?: number },
): ShowcaseFilm => ({
  media: {
    id: `00000000-0000-4000-8000-${serial.toString().padStart(12, '0')}`,
    libraryId: '00000000-0000-4000-8000-0000000000a1',
    title,
    year,
    durationSeconds: 9000,
    width: 3840,
    height: 2160,
    videoCodec: 'hevc',
    videoRange: 'HDR10',
    addedAt: '2026-12-01T00:00:00.000Z',
    hasPoster: true,
    hasBackdrop: art.backdrop !== undefined,
    hasLogo: false,
    seriesId: null,
  },
  ...art,
});

export { aShowcaseFilm };
