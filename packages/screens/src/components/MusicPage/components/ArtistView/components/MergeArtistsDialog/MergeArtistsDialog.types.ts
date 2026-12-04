type MergeArtistsDialogProps = {
  artist: { id: string; libraryId: string; name: string } | null;
  onClose: () => void;
};

export type { MergeArtistsDialogProps };
