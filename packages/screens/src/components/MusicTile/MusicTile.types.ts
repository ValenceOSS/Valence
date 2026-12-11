import type { ReactNode } from 'react';
import type { ActionMenuGroup } from '@ValenceUI/ActionMenu.types';

type MusicTileProps = {
  title: string;
  isTitleShown?: boolean;
  isCaptionShown?: boolean;
  detail: string;
  artwork: ReactNode;
  onOpen: () => void;
  onPlay?: () => void;
  onRequest?: () => void;
  isPlaying?: boolean;
  onPointingAt?: () => void;
  onPointingAway?: () => void;
  menu?: ActionMenuGroup[];
  shape?: 'square' | 'round';
  badge?: string;
};

export type { MusicTileProps };
