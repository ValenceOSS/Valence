import { z } from "zod";
import { VideoChapterListSchema } from "@ValenceContracts/schemas/VideoChapter";

const CHAPTER_USES = ["automatic", "files", "found"] as const;

const ChapterUseSchema = z.enum(CHAPTER_USES);

const CHAPTER_FINDERS = ["contents", "catalogue", "heard", "scenes"] as const;

const ChapterFinderSchema = z.enum(CHAPTER_FINDERS);

const MOST_CHAPTERS = 5000;

const ChapterTitlesSchema = z.object({
  chapters: VideoChapterListSchema,
  use: ChapterUseSchema,
  isEdited: z.boolean().describe("Whether any of the chapters were edited by hand."),
  lastsSeconds: z
    .number()
    .nonnegative()
    .describe("How long the audiobook, film or episode lasts, none where that is not known."),
  foundBy: z
    .string()
    .nullable()
    .describe("How Valence found chapters of its own for this title, where it did."),
});

const SaveChapterTitlesSchema = z.object({
  use: ChapterUseSchema,
  chapters: z
    .array(
      z.object({
        title: z
          .string()
          .max(1000)
          .describe("Its title, or empty for the one it had before any edits."),
        startSeconds: z.number().nonnegative(),
      }),
    )
    .min(1)
    .max(MOST_CHAPTERS)
    .nullable()
    .describe(
      "Every chapter, in order, the first starting where the title does, or null to forget what was edited.",
    ),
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
