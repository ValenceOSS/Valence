type ImportPlaylistDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onImported: (playlistId: string) => void;
};

export type { ImportPlaylistDialogProps };
