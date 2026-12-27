import type { CardOrigin } from '@ValenceScreens/linking/CardOrigin';

type MusicArtworkProps = {
  src: string | null;
  label: string;
  shape?: 'square' | 'round' | 'row';
  isLifted?: boolean;
  travelsAs?: string;
  origin?: CardOrigin;
  className?: string;
};

export type { MusicArtworkProps };
