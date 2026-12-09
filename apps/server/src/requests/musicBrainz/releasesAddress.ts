/**
 * Where MusicBrainz lists one page of official releases, each with its songs and release group.
 * MusicBrainz lists fewer releases a page when it lists their songs, so what is read of every
 * release, such as its label, format or barcode, is read from `releaseFactsAddress` instead.
 *
 * @param of - The artist, or the one release group, whose releases to list.
 * @param page - Which page, from nought.
 * @param perPage - How many releases a page holds.
 * @returns The address.
 */
const releasesAddress = (
  of: { artist: string } | { releaseGroup: string },
  page: number,
  perPage: number,
): string => {
  const filter =
    'artist' in of
      ? `artist=${encodeURIComponent(of.artist)}`
      : `release-group=${encodeURIComponent(of.releaseGroup)}`;

  return `https://musicbrainz.org/ws/2/release?${filter}&status=official&inc=recordings+release-groups&limit=${perPage.toString()}&offset=${(page * perPage).toString()}&fmt=json`;
};

export { releasesAddress };
