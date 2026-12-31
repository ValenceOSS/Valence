import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";
import type { FoundChapters } from "@ValenceServer/chapters/KeptFoundSchema";

type AudiobookToName = {
  id: string;
  title: string;
  bookNames: string[];
  authors: string[];
  files: { path: string; title: string; durationSeconds: number; marks: MatchedChapter[] }[];
  wantsFound: boolean;
  found: FoundChapters | null;
};

type EbookBeside = {
  bookId: string;
  path: string;
  title: string;
  authors: string[];
  addedAt: string;
};

type VideoToSplit = {
  id: string;
  path: string;
  durationSeconds: number;
  found: FoundChapters | null;
};

type ChapterFindingStore = {
  audiobookIds: () => Promise<string[]>;
  audiobook: (bookId: string) => Promise<AudiobookToName | null>;
  ebooks: () => Promise<EbookBeside[]>;
  videos: (splitsAll: boolean) => Promise<VideoToSplit[]>;
  keepForBook: (bookId: string, found: FoundChapters) => Promise<void>;
  keepForMedia: (mediaId: string, found: FoundChapters) => Promise<void>;
};

export type { AudiobookToName, ChapterFindingStore, EbookBeside, VideoToSplit };
