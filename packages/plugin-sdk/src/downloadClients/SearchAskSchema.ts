import { z } from 'zod';

const SearchAskSchema = z.object({
  mode: z.enum(['music', 'book', 'search']),
  query: z.string().max(200),
  artist: z.string().max(200).nullable(),
  album: z.string().max(200).nullable(),
  track: z.string().max(200).nullable().default(null),
});

type SearchAsk = z.infer<typeof SearchAskSchema>;

export type { SearchAsk };

export { SearchAskSchema };
