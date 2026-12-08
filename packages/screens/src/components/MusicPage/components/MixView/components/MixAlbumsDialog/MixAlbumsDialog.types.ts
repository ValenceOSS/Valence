import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MixAlbum = {
  key: string;
  album: string;
  artist: string;
  coverUrl: string | null;
  songCount: number;
  song: PlaylistMissingSong;
};

type MixAlbumsDialogProps = {
  name: string;
  albums: readonly MixAlbum[];
  isOpen: boolean;
  onClose: () => void;
};

export type { MixAlbum, MixAlbumsDialogProps };
