import { z } from 'zod';
import { CatalogueTrackSchema } from '@ValenceContracts/schemas/CatalogueTitle';

const AppleAlbumDetailSchema = z.object({
  notes: z.string().nullable(),
  genre: z.string().nullable(),
  label: z.string().nullable(),
  tracks: z.array(CatalogueTrackSchema),
});

type AppleAlbumDetail = z.infer<typeof AppleAlbumDetailSchema>;

export type { AppleAlbumDetail };

export { AppleAlbumDetailSchema };
