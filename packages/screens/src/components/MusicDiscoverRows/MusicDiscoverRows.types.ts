type MusicDiscoverRow = 'trendingArtists' | 'popularAlbums' | 'releases';

type MusicDiscoverRowsProps = {
  onAsk: (asking: string) => void;
  rows?: readonly MusicDiscoverRow[];
};

export type { MusicDiscoverRow, MusicDiscoverRowsProps };
