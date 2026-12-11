import type { MusicView } from '@ValenceClient/music/musicView';

type QuickPick = {
  key: string;
  label: string;
  kind?: string;
  to: MusicView;
  artworkUrl: string | null;
  isLiked?: boolean;
};

type QuickPicksProps = {
  picks: readonly QuickPick[];
};

export type { QuickPick, QuickPicksProps };
