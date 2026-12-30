import type { MatchedChapter } from './MatchedChapter';

type RecordingChapters = {
  chapters: MatchedChapter[];
  runtimeSeconds: number | null;
  introSeconds: number;
  outroSeconds: number;
};

export type { RecordingChapters };
