import type { ReactNode } from 'react';

type RisingProps = {
  children: ReactNode;
  turn?: number;
  after?: number;
  isArrived?: boolean;
  stretches?: boolean;
};

export type { RisingProps };
