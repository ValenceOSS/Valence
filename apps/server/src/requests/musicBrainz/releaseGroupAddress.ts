/**
 * Where MusicBrainz describes a release group with its artists and genres together, so the album
 * page and what else it shows of the album ask for it once between them.
 *
 * @param releaseGroupId - The release group.
 * @returns The address.
 */
const releaseGroupAddress = (releaseGroupId: string): string =>
  `https://musicbrainz.org/ws/2/release-group/${encodeURIComponent(releaseGroupId)}?inc=artist-credits+genres&fmt=json`;

export { releaseGroupAddress };
