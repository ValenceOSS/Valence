import type { ReactNode } from 'react';
import type { Glyph } from '../Glyph';

type SharePart = {
  label: string;
  amount: number;
  id?: string;
  colour?: string;
  icon?: Glyph;
  about?: ReactNode;
  onOpen?: () => void;
};

type ShareBarProps = {
  label: string;
  parts: readonly SharePart[];
  total?: number;
  restLabel?: string;
  restIcon?: Glyph;
  restAbout?: ReactNode;
  format?: (amount: number, share: number) => string;
  headline?: { value: ReactNode; caption?: ReactNode } | false;
  about?: (share: number) => ReactNode;
  action?: ReactNode;
  columns?: 1 | 2;
  empty?: ReactNode;
  className?: string;
};

export type { SharePart, ShareBarProps };
