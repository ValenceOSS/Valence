import type { SegmentMarker, SegmentSpan } from '@ValenceContracts/schemas/SegmentMarker';
import type { VideoChapter } from '@ValenceContracts/schemas/VideoChapter';

type SkipMarkerRowProps = {
  marker: SegmentMarker;
  chapters: readonly VideoChapter[];
  isEpisode: boolean;
  isEditing: boolean;
  isBusy: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: (span: SegmentSpan | null, isWholeSeason: boolean) => void;
  onClear: (isWholeSeason: boolean) => void;
};

export type { SkipMarkerRowProps };
