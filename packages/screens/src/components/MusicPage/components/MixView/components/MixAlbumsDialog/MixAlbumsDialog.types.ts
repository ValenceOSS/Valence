import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { MissingSongToAsk } from '@ValenceClient/requests/MissingSongToAsk';

type MixAlbum = {
  key: string;
  album: string;
  artist: string;
  coverUrl: string | null;
  songCount: number;
  song: PlaylistMissingSong;
};

type MixAlbumsDialogProps = {
  albums: readonly MixAlbum[];
  songs?: readonly MissingSongToAsk[];
  isOpen: boolean;
  onClose: () => void;
};

export type { MixAlbum, MixAlbumsDialogProps };
