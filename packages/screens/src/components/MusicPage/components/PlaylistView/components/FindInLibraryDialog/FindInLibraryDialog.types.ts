import type { MusicTrack } from '@ValenceContracts/schemas/Music';

type FindInLibraryDialogProps = {
  song: { title: string; artist: string } | null;
  onClose: () => void;
  onPick: (track: MusicTrack) => void;
};

export type { FindInLibraryDialogProps };
