import type { SongOnScreen } from '@ValenceContracts/schemas/OnScreen';

type OnScreenSongProps = {
  song: SongOnScreen;
  onOpenAlbum: (albumId: string) => void;
  hasMenu?: boolean;
};

export type { OnScreenSongProps };
