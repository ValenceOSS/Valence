import type { ChapterDraft } from '@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterDraft.types';

type ChapterRowProps = {
  chapter: ChapterDraft;
  number: number;
  isWrong: boolean;
  isNew: boolean;
  isPlaying: boolean;
  isDisabled: boolean;
  onChange: (change: Partial<ChapterDraft>) => void;
  onPlay: (() => void) | null;
  onAddAfter: () => void;
  onRemove: (() => void) | null;
};

export type { ChapterRowProps };
