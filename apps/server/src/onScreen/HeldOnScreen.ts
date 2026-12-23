import { z } from 'zod';
import { StretchSchema } from '@ValenceContracts/schemas/OnScreen';

const HeldAppearancesSchema = z.array(
  z.object({ personId: z.number().int().positive(), appearances: z.array(StretchSchema) }),
);

const HeldSongsSchema = z.array(
  StretchSchema.extend({
    title: z.string(),
    artist: z.string(),
    album: z.string().nullable(),
  }),
);

type HeldAppearances = z.infer<typeof HeldAppearancesSchema>;
type HeldSongs = z.infer<typeof HeldSongsSchema>;

export type { HeldAppearances, HeldSongs };

export { HeldAppearancesSchema, HeldSongsSchema };
