import { z } from 'zod';

const MOST_FILE_CHARACTERS = 4 * 1024 * 1024;

const PlaylistImportSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('file'),
    fileName: z.string().trim().min(1).max(300),
    text: z.string().min(1).max(MOST_FILE_CHARACTERS),
  }),
  z.object({ kind: z.literal('listenbrainz'), playlistId: z.string().uuid() }),
  z.object({ kind: z.literal('spotify'), url: z.string().trim().url().max(500) }),
  z.object({ kind: z.literal('youtube'), url: z.string().trim().url().max(500) }),
  z.object({ kind: z.literal('apple'), url: z.string().trim().url().max(500) }),
  z.object({ kind: z.literal('deezer'), url: z.string().trim().url().max(500) }),
  z.object({
    kind: z.literal('lastfm'),
    user: z.string().trim().min(1).max(100),
    list: z.enum(['loved', 'top']),
  }),
]);

type PlaylistImportSource = z.infer<typeof PlaylistImportSourceSchema>;

export type { PlaylistImportSource };

export { PlaylistImportSourceSchema };
