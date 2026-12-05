import type { ReactNode } from 'react';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

type MusicShelfLayout = 'rail' | 'grid';

type MusicShelfTile = { key: string; tile: ReactNode };

type MusicShelfProps = {
  heading: string;
  layout?: MusicShelfLayout;
  size?: 'regular' | 'large';
  count?: number;
  gridSize?: MediaGridSize;
  action?: ReactNode;
  tiles: readonly MusicShelfTile[];
};

export type { MusicShelfLayout, MusicShelfProps, MusicShelfTile };
