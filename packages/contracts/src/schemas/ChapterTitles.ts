import { z } from 'zod';
import { VideoChapterListSchema } from './VideoChapter';

const CHAPTER_USES = ['automatic', 'files', 'found'] as const;

const ChapterUseSchema = z.enum(CHAPTER_USES);

const CHAPTER_FINDERS = ['contents', 'catalogue', 'heard', 'scenes'] as const;

const ChapterFinderSchema = z.enum(CHAPTER_FINDERS);

const MOST_CHAPTERS = 5000;

const ChapterTitlesSchema = z.object({
  chapters: VideoChapterListSchema,
  use: ChapterUseSchema,
  isEdited: z.boolean().describe('Whether any of the titles were typed by hand.'),
  foundBy: z
    .string()
    .nullable()
    .describe('How Valence found chapters of its own for this title, where it did.'),
});

const SaveChapterTitlesSchema = z.object({
  use: ChapterUseSchema,
  titles: z
    .array(z.string().max(1000).nullable())
    .max(MOST_CHAPTERS)
    .nullable()
    .describe('A title for every chapter, in order, or null to forget what was typed.'),
});

type ChapterUse = z.infer<typeof ChapterUseSchema>;

type ChapterFinder = z.infer<typeof ChapterFinderSchema>;

type ChapterTitles = z.infer<typeof ChapterTitlesSchema>;

type SaveChapterTitles = z.infer<typeof SaveChapterTitlesSchema>;

export type { ChapterFinder, ChapterTitles, ChapterUse, SaveChapterTitles };

export {
  CHAPTER_FINDERS,
  CHAPTER_USES,
  ChapterFinderSchema,
  ChapterTitlesSchema,
  ChapterUseSchema,
  SaveChapterTitlesSchema,
};
