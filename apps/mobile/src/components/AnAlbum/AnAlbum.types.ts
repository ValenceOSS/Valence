type AnAlbumProps = {
  albumId: string;
  onAlbum: (albumId: string) => void;
  onArtist: (artistId: string) => void;
  onCompilations?: () => void;
  onPlaylist?: (playlistId: string) => void;
  onBack: () => void;
};

export type { AnAlbumProps };
