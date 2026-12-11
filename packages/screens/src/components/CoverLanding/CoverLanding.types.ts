import type { ReactNode } from 'react';

type CoverLandingProps = {
  names: readonly string[];
  isFinal?: boolean;
  children?: ReactNode;
  className?: string;
};

export type { CoverLandingProps };
