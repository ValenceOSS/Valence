import { z } from 'zod';

const DeezerTrackSchema = z.object({
  title: z.string(),
  artist: z.object({ name: z.string() }),
  duration: z.number().nullable().optional().catch(undefined),
  album: z
    .object({
      title: z.string().nullable().catch(null),
      cover_medium: z.string().nullable().catch(null),
    })
    .nullable()
    .catch(null),
});

export { DeezerTrackSchema };
