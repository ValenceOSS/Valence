import type { ReactNode } from 'react';

type CrashBoundaryProps = {
  children: ReactNode;
};

type CrashBoundaryState = {
  thrown: Error | null;
};

export type { CrashBoundaryProps, CrashBoundaryState };
