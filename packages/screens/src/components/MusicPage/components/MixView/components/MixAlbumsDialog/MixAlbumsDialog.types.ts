import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MixAlbum = {
  key: string;
  album: string;
  artist: string;
  coverUrl: string | null;
  song: PlaylistMissingSong;
};

type MixAlbumsDialogProps = {
  albums: readonly MixAlbum[];
  isOpen: boolean;
  onClose: () => void;
  onChoose: (song: PlaylistMissingSong) => void;
};

export type { MixAlbum, MixAlbumsDialogProps };
