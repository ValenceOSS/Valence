import type { ReactNode } from 'react';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

type MusicShelfLayout = 'rail' | 'grid';

type MusicShelfTile = { key: string; tile: ReactNode };

type ShelfReach = 'library' | 'beyond';

type MusicShelfProps = {
  heading: string;
  layout?: MusicShelfLayout;
  size?: 'regular' | 'large';
  count?: number;
  about?: string | undefined;
  reach?: ShelfReach;
  gridSize?: MediaGridSize;
  action?: ReactNode;
  tiles: readonly MusicShelfTile[];
};

export type { MusicShelfLayout, MusicShelfProps, MusicShelfTile, ShelfReach };
