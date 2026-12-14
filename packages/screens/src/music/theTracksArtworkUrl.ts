/**
 * The public address of an album's cover, for handing to something that fetches it for itself, such
 * as Discord.
 *
 * Only an album matched to MusicBrainz has one, at the Cover Art Archive. The server's own copy is
 * never handed out: its address would say where the server is and what it holds, and it answers
 * nobody who is not signed in anyway.
 *
 * @param releaseGroupId - The MusicBrainz release group the album was matched to, where it was.
 * @returns The address, or nothing where the album was never matched.
 */
const theTracksArtworkUrl = (releaseGroupId: string | null): string | null =>
  releaseGroupId === null
    ? null
    : `https://coverartarchive.org/release-group/${encodeURIComponent(releaseGroupId)}/front-500`;

export { theTracksArtworkUrl };
