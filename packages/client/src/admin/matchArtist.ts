import { z } from 'zod';
import { sendSayingWhy } from '@ValenceClient/admin/sendSayingWhy';

const MatchedSchema = z.object({ artistId: z.string() });

/**
 * Says which MusicBrainz artist an artist in the library is, or forgets it so its files say again.
 * An artist matched to one the library already knows under another name is merged into it.
 *
 * @param artistId - The artist.
 * @param musicBrainzId - The MusicBrainz artist, or nothing to forget the match.
 * @returns The artist it now is, which differs where it was merged, or why it was refused.
 */
const matchArtist = (
  artistId: string,
  musicBrainzId: string | null,
): Promise<{ artistId: string } | { problem: string }> =>
  sendSayingWhy(
    `/api/admin/music/artists/${encodeURIComponent(artistId)}/match`,
    musicBrainzId === null ? 'DELETE' : 'PUT',
    MatchedSchema,
    musicBrainzId === null ? undefined : { musicBrainzId },
  );

export { matchArtist };
