import { z } from 'zod';

const SongFoundSchema = z.object({
  preview: z.string().nullable(),
  seconds: z.number().nonnegative().nullable(),
});

type SongFound = z.infer<typeof SongFoundSchema>;

export type { SongFound };

export { SongFoundSchema };
