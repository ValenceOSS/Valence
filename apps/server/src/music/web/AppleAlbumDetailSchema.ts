import { z } from 'zod';

const AppleAlbumDetailSchema = z.object({
  notes: z.string().nullable(),
  genre: z.string().nullable(),
  label: z.string().nullable(),
});

type AppleAlbumDetail = z.infer<typeof AppleAlbumDetailSchema>;

export type { AppleAlbumDetail };

export { AppleAlbumDetailSchema };
