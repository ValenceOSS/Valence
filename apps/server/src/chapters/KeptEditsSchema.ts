import { z } from 'zod';
import { ChapterUseSchema } from '@ValenceContracts/schemas/ChapterTitles';
import { VideoChapterListSchema } from '@ValenceContracts/schemas/VideoChapter';

const ChapterEditsSchema = z.object({
  use: ChapterUseSchema,
  edited: z
    .object({ lastsSeconds: z.number().nonnegative(), chapters: VideoChapterListSchema })
    .nullable(),
});

const KeptEditsSchema = ChapterEditsSchema.catch({ use: 'automatic', edited: null });

type ChapterEdits = z.infer<typeof ChapterEditsSchema>;

export type { ChapterEdits };

export { KeptEditsSchema };
