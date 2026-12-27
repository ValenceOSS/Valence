import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type ChoiceTileProps = {
  label: string;
  onClick: () => void;
  icon?: Glyph | undefined;
  showsLabel?: boolean | undefined;
  backdrop?: ReactNode | undefined;
  children?: ReactNode | undefined;
  shape?: 'square' | 'wide' | undefined;
  onRemove?: (() => void) | undefined;
  removeLabel?: string | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
};

export type { ChoiceTileProps };
