import type { IconGlyph } from '@ValenceUI/Icon.types';

type SegmentedItem = {
  id: string;
  label: string;
  isAbsent?: boolean;
  icon?: IconGlyph;
  iconClassName?: string;
};

type SegmentedSize = 'xs' | 'sm' | 'md';

type SegmentedTone = 'inverted' | 'accent' | 'card';

type SegmentedRowProps = {
  label: string;
  size?: SegmentedSize;
  tone?: SegmentedTone;
  items: readonly SegmentedItem[];
  value: string;
  onSelect: (id: string) => void;
  fills?: boolean;
  isDisabled?: boolean;
  className?: string;
};

export type { SegmentedItem, SegmentedRowProps, SegmentedSize, SegmentedTone };
