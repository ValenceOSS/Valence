import type { MatchedChapter } from "@ValenceServer/books/matching/MatchedChapter";

type RecordingChapters = {
  chapters: MatchedChapter[];
  runtimeSeconds: number | null;
  introSeconds: number;
  outroSeconds: number;
};

export type { RecordingChapters };
