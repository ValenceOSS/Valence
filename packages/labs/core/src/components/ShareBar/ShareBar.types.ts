import type { ReactNode } from 'react';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type SharePart = {
  label: string;
  amount: number;
  id?: string | undefined;
  colour?: string | undefined;
  icon?: Glyph | undefined;
  about?: ReactNode | undefined;
  onOpen?: (() => void) | undefined;
};

type ShareBarProps = {
  label: string;
  parts: readonly SharePart[];
  total?: number | undefined;
  restLabel?: string | undefined;
  restIcon?: Glyph | undefined;
  restAbout?: ReactNode | undefined;
  format?: ((amount: number, share: number) => string) | undefined;
  headline?: { value: ReactNode; caption?: ReactNode | undefined } | false;
  about?: ((share: number) => ReactNode) | undefined;
  action?: ReactNode | undefined;
  columns?: 1 | 2 | undefined;
  empty?: ReactNode | undefined;
  className?: string | undefined;
};

export type { SharePart, ShareBarProps };
