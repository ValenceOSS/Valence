import type { Segment } from '@ValenceMobile/components/SegmentedRow/SegmentedRow.types';

type AChoiceMenuProps = {
  label: string;
  items: readonly Segment[];
  value: string | null;
  onSelect: (id: string) => void;
  isDark?: boolean;
  isPlain?: boolean;
};

export type { AChoiceMenuProps };
