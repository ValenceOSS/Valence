import type { ReactNode } from 'react';

type ACarriedProps = {
  tag: string;
  draws: () => ReactNode;
  adds?: ((side: number) => ReactNode) | null;
  isReady?: boolean;
  children?: ReactNode;
};

export type { ACarriedProps };
