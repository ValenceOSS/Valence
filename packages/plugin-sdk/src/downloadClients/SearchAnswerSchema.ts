import { z } from 'zod';
import { RefusedSchema } from '@ValenceSDK/remoteFiles/RefusedSchema';

const MOST_FOUND = 100;

const SearchAnswerSchema = z.union([
  z.object({
    releases: z
      .array(
        z.object({
          ref: z.string().min(1).max(2000),
          title: z.string().min(1).max(500),
          sizeBytes: z.number().int().nonnegative().nullable().default(null),
          files: z.number().int().nonnegative().nullable().default(null),
          sources: z.number().int().nonnegative().nullable().default(null),
        }),
      )
      .max(MOST_FOUND),
  }),
  RefusedSchema,
]);

type SearchAnswer = z.infer<typeof SearchAnswerSchema>;

export type { SearchAnswer };

export { MOST_FOUND, SearchAnswerSchema };
