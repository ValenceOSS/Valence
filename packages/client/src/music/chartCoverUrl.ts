/**
 * Where a country's chart cover is read from: its flag, lit as Valence draws it, or the world's
 * chart's own where there is no country.
 *
 * @param country - The country's two-letter code, or nothing for the world's chart.
 * @returns The cover's address.
 */
const chartCoverUrl = (country: string | null): string =>
  `/api/music/editors/flags/${encodeURIComponent(country ?? 'GL')}`;

export { chartCoverUrl };
