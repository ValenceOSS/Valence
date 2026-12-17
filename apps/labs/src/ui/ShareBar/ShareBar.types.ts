import type { ReactNode } from 'react';

type SharePart = { label: string; amount: number };

type ShareBarProps = {
  label: string;
  parts: readonly SharePart[];
  total?: number;
  restLabel?: string;
  format?: (amount: number, share: number) => string;
  headline?: { value: ReactNode; caption?: ReactNode } | false;
  empty?: ReactNode;
  className?: string;
};

export type { SharePart, ShareBarProps };
