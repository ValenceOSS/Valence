import type { ReactNode } from 'react';
import type { AudioTile } from './AudioTile';

type PartOfAudio = {
  above: ReactNode;
  tiles: readonly AudioTile[];
  below?: ReactNode;
};

export type { PartOfAudio };
