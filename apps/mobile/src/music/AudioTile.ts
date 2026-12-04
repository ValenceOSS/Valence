import type { ReactNode } from 'react';

type AudioTile = {
  key: string;
  draw: (side: number) => ReactNode;
};

export type { AudioTile };
