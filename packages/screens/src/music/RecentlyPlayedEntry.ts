import type { MusicView } from '@ValenceClient/music/musicView';

type RecentlyPlayedEntry = {
  key: string;
  name: string;
  detail: string;
  kindName: string;
  view: MusicView;
  artworkUrl: string | null;
  shape: 'square' | 'round';
  isLiked: boolean;
};

export type { RecentlyPlayedEntry };
