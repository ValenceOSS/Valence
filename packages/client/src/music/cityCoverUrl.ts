/**
 * Where the photograph a city's chart is drawn on is read from.
 *
 * @param place - The city, as the catalogue names it.
 * @returns The photograph's address.
 */
const cityCoverUrl = (place: string): string =>
  `/api/music/editors/cities/${encodeURIComponent(place)}`;

export { cityCoverUrl };
