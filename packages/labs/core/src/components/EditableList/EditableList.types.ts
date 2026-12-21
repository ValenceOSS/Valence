import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type EditableListProps = {
  label: string;
  children?: ReactNode | undefined;
  onAdd: () => void;
  addLabel?: string | undefined;
  addIcon?: Glyph | undefined;
  empty?: ReactNode | undefined;
  className?: string | undefined;
};

export type { EditableListProps };
