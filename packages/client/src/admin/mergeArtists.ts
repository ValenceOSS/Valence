import { sendCorrection } from '@ValenceClient/admin/sendCorrection';

/**
 * Merges other artists into an artist: their albums, songs and followers become its, and their
 * names are filed under it by every scan from now on.
 *
 * @param artistId - The artist kept.
 * @param otherIds - The artists merged into it.
 * @returns Nothing where they were merged, or why they were not.
 */
const mergeArtists = (artistId: string, otherIds: readonly string[]): Promise<string | null> =>
  sendCorrection(`/api/admin/music/artists/${encodeURIComponent(artistId)}/merge`, 'POST', {
    artistIds: otherIds,
  });

export { mergeArtists };
