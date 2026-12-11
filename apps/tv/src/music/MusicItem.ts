import type { ListenedView } from '@ValenceTv/music/ListenedView';

type MusicItemKind =
  | 'album'
  | 'artist'
  | 'playlist'
  | 'folder'
  | 'liked'
  | 'mix'
  | 'song'
  | 'podcast'
  | 'episode'
  | 'station'
  | 'book';

type MusicItem = {
  kind: MusicItemKind;
  id: string;
  title: string;
  detail: string;
  art: string | null;
  view: ListenedView | null;
  act?: () => void;
};

export type { MusicItem, MusicItemKind };
