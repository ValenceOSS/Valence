import type { IconGlyph } from '@ValenceLabs/core/components/Icon/Icon.types';
import type { ReactNode } from 'react';

type BarButtonDrawing =
  | { glyph: IconGlyph; litGlyph?: IconGlyph; face?: never }
  | { face: ReactNode; glyph?: never; litGlyph?: never };

type BarButtonProps = BarButtonDrawing & {
  label: string;
  badge?: IconGlyph;
  iconSize?: number;
  isLit?: boolean;
  isDisabled?: boolean;
  className?: string;
  onClick: () => void;
};

export type { BarButtonProps };
