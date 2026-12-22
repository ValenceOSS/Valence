import type { ReactNode } from 'react';

type CrashBoundaryProps = {
  children: ReactNode;
  size: 'compact' | 'section' | 'page';
};

type CrashBoundaryState = {
  hasFailed: boolean;
  message: string | null;
};

export type { CrashBoundaryProps, CrashBoundaryState };
