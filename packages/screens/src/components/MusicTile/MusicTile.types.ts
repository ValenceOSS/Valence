import type { ReactNode } from 'react';
import type { MenuGroup } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';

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
  menu?: MenuGroup[];
  shape?: 'square' | 'round';
  badge?: string;
};

export type { MusicTileProps };
