import { z } from 'zod';
import { sendSayingWhy } from '@ValenceClient/admin/sendSayingWhy';

const SeparatedSchema = z.object({ jobId: z.string().nullable() });

/**
 * Separates a name merged into an artist, so the songs credited to it become an artist of their own
 * again once they are read again.
 *
 * @param artistId - The artist the name was merged into.
 * @param name - The name.
 * @returns The job reading the songs again, or why it was refused.
 */
const separateArtistAlias = (
  artistId: string,
  name: string,
): Promise<{ jobId: string | null } | { problem: string }> =>
  sendSayingWhy(
    [
      `/api/admin/music/artists/${encodeURIComponent(artistId)}/aliases`,
      new URLSearchParams({ name }).toString(),
    ].join('?'),
    'DELETE',
    SeparatedSchema,
  );

export { separateArtistAlias };
