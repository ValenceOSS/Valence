import type { ChapterTitles, SaveChapterTitles } from '@ValenceContracts/schemas/ChapterTitles';

type SavedChapterTitles = ChapterTitles | 'unknown' | 'countDiffers';

type ChapterTitlesService = {
  ofBook: (bookId: string) => Promise<ChapterTitles | null>;
  ofMedia: (mediaId: string) => Promise<ChapterTitles | null>;
  saveBook: (bookId: string, change: SaveChapterTitles) => Promise<SavedChapterTitles>;
  saveMedia: (mediaId: string, change: SaveChapterTitles) => Promise<SavedChapterTitles>;
};

export type { ChapterTitlesService, SavedChapterTitles };
