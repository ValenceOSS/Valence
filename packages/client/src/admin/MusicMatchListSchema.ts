import { z } from 'zod';
import { MusicCatalogueHitSchema } from '@ValenceContracts/schemas/MediaRequest';

const MusicMatchListSchema = z.object({ matches: z.array(MusicCatalogueHitSchema) });

export { MusicMatchListSchema };
