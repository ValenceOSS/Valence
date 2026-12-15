/**
 * Where TMDB serves one of its pictures at a given width.
 *
 * @param width - The width TMDB names, such as w342 for a poster or w780 for a backdrop.
 * @param path - The picture's TMDB path, beginning with a slash.
 * @returns The address.
 */
const tmdbArt = (width: 'w342' | 'w780', path: string): string =>
  `https://image.tmdb.org/t/p/${width}${path}`;

export { tmdbArt };
