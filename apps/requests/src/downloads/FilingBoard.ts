import type { FilingProgress } from '@ValenceContracts/schemas/DownloadQueue';

type FilingState = 'waiting' | 'importing';

type FilingBoard = {
  stateOf: (downloadId: string) => FilingState | null;
  line: (downloadIds: readonly string[]) => void;
  begin: (downloadId: string) => void;
  idle: () => void;
  report: (downloadId: string, progress: FilingProgress) => void;
  progressOf: (downloadId: string) => FilingProgress | null;
  ask: (downloadId: string) => void;
  asked: () => string[];
  isAsked: (downloadId: string) => boolean;
  mark: () => number;
  settle: (askedUpTo: number) => void;
};

export type { FilingBoard, FilingState };
