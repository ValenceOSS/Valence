import type { ReactNode } from 'react';

type CoverRect = { x: number; y: number; width: number; height: number };

type CoverFlightState = {
  id: number;
  names: ReadonlySet<string>;
  from: CoverRect;
  to: CoverRect | null;
  cover: ReactNode;
  isLanding: boolean;
};

export type { CoverFlightState, CoverRect };
