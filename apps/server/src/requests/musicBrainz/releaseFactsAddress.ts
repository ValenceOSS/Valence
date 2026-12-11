/**
 * Where MusicBrainz lists every official release of a release group, up to a hundred, with their
 * labels, formats, barcodes, genres and the release group itself with its artist, but not their
 * songs, so none are left off the page; the album itself, what else the album page shows of it and
 * the barcodes Apple is asked by are all read from it, in one request between them.
 *
 * @param releaseGroupId - The release group.
 * @returns The address.
 */
const releaseFactsAddress = (releaseGroupId: string): string =>
  `https://musicbrainz.org/ws/2/release?release-group=${encodeURIComponent(releaseGroupId)}&status=official&inc=labels+media+release-groups+artist-credits+genres&limit=100&fmt=json`;

export { releaseFactsAddress };
