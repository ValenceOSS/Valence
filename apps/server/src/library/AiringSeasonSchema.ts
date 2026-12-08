import { z } from 'zod';

const AiringSeasonSchema = z.object({
  seasonNumber: z.number().int(),
  episodes: z.array(
    z.object({
      episodeNumber: z.number().int(),
      title: z.string(),
      airDate: z.string(),
      stillUrl: z.string().nullable(),
    }),
  ),
});

export { AiringSeasonSchema };
