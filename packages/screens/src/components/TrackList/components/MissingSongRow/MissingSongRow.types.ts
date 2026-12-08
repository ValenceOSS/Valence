type MissingSongRowProps = {
  number: number;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  showsAlbum: boolean;
  showsArtwork: boolean;
  onChoose?: (() => void) | undefined;
  onRemove?: (() => void) | undefined;
  onFind?: (() => void) | undefined;
};

export type { MissingSongRowProps };
