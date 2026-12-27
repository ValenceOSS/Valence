import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type SessionPillProps = {
  children: ReactNode;
  glyph?: Glyph;
  side?: 'left' | 'right';
};

export type { SessionPillProps };
