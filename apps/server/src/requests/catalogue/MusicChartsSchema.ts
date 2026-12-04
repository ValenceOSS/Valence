import { z } from 'zod';

const MusicChartsSchema = z.object({
  albums: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      artist: z.string(),
      coverUrl: z.string().nullable(),
    }),
  ),
  artists: z.array(
    z.object({ id: z.string(), name: z.string(), pictureUrl: z.string().nullable() }),
  ),
});

export { MusicChartsSchema };
