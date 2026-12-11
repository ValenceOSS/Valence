import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MissingSongDialogProps = {
  song: PlaylistMissingSong | null;
  albumMusicBrainzId?: string;
  onClose: () => void;
};

export type { MissingSongDialogProps };
