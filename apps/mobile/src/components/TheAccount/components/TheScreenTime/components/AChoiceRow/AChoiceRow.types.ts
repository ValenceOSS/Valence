import type { Segment } from '@ValenceMobile/components/SegmentedRow/SegmentedRow.types';

type AChoiceRowProps = {
  title: string;
  items: readonly Segment[];
  value: string | null;
  onSelect: (id: string) => void;
};

export type { AChoiceRowProps };
