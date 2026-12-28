import { z } from 'zod';
import { ChapterFinderSchema } from '@ValenceContracts/schemas/ChapterTitles';
import { VideoChapterListSchema } from '@ValenceContracts/schemas/VideoChapter';

const FoundChaptersSchema = z.object({
  foundBy: ChapterFinderSchema.nullable(),
  tried: z.array(ChapterFinderSchema),
  lookedAt: z.string(),
  lastsSeconds: z.number().nonnegative(),
  chapters: VideoChapterListSchema,
});

const KeptFoundSchema = FoundChaptersSchema.nullable().catch(null);

type FoundChapters = z.infer<typeof FoundChaptersSchema>;

export type { FoundChapters };

export { KeptFoundSchema };
