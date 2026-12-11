type AMissingSongProps = {
  title: string;
  artist: string;
  hasCover: boolean;
  coverUrl: string | null;
  previewUrl?: string | null;
  asksForTheSong?: boolean;
  isRequested?: boolean;
  onChoose?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  onArtist?: (() => void) | undefined;
  onAlbum?: (() => void) | undefined;
};

export type { AMissingSongProps };
