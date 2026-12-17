import type { Glyph } from '../Glyph';
import type { ReactNode } from 'react';

type ButtonSplitProps = { label: string; children: ReactNode; side?: 'top' | 'bottom'; align?: 'start' | 'center' | 'end'; icon?: Glyph; marked?: boolean };

const ButtonSplit = ({ children }: ButtonSplitProps) => <>{children}</>;
ButtonSplit.displayName = 'ButtonSplit';

export { ButtonSplit };
export type { ButtonSplitProps };
