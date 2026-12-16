import type { ReactNode } from 'react';

type AGroupProps = {
  children: ReactNode;
  title?: string;
  isSeeThrough?: boolean;
  lineFrom?: number;
  isSmooth?: boolean;
};

export type { AGroupProps };
