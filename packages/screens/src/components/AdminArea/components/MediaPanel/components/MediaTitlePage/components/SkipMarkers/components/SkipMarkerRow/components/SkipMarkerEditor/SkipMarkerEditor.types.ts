import type { SegmentSpan } from '@ValenceContracts/schemas/SegmentMarker';
import type { VideoChapter } from '@ValenceContracts/schemas/VideoChapter';

type SkipMarkerEditorProps = {
  span: { startSeconds: number; endSeconds: number } | null;
  chapters: readonly VideoChapter[];
  isEpisode: boolean;
  hasOverride: boolean;
  isBusy: boolean;
  onSave: (span: SegmentSpan | null, isWholeSeason: boolean) => void;
  onClear: (isWholeSeason: boolean) => void;
  onCancel: () => void;
};

export type { SkipMarkerEditorProps };
