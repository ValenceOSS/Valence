import type { ChaptersOf } from '@ValenceClient/admin/ChaptersOf.types';

type ChapterTitlesDialogProps = {
  of: ChaptersOf | null;
  name: string;
  onClose: () => void;
};

export type { ChapterTitlesDialogProps };
