import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { ReactNode } from 'react';

type ButtonSplitProps = {
  label: string;
  children: ReactNode;
  side?: 'top' | 'bottom' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  icon?: Glyph | undefined;
  marked?: boolean | undefined;
};

const ButtonSplit = ({ children }: ButtonSplitProps) => <>{children}</>;
ButtonSplit.displayName = 'ButtonSplit';

export { ButtonSplit };
export type { ButtonSplitProps };
