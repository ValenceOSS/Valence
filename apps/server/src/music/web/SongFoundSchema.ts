import { z } from 'zod';

const SongFoundSchema = z.object({
  trackId: z.number().int().positive().nullable(),
  seconds: z.number().nonnegative().nullable(),
});

type SongFound = z.infer<typeof SongFoundSchema>;

export type { SongFound };

export { SongFoundSchema };
