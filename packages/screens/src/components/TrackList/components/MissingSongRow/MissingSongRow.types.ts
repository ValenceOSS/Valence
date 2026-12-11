type MissingSongRowProps = {
  number: number;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  seconds?: number | null;
  previewUrl?: string | null;
  showsAlbum: boolean;
  showsArtwork: boolean;
  columns?: string;
  asksForTheSong?: boolean;
  isRequested?: boolean;
  onChoose?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  onFind?: (() => void) | undefined;
  onBlock?: (() => void) | undefined;
  onArtist?: (() => void) | undefined;
  onAlbum?: (() => void) | undefined;
};

export type { MissingSongRowProps };
