import type { ReactNode } from 'react';

type TheSongsProps = {
  header: ReactNode;
  onAlbum: (albumId: string) => void;
  onArtist: (artistId: string) => void;
  onPlaylist: (playlistId: string) => void;
  onScrolled?: (isScrolled: boolean) => void;
};

export type { TheSongsProps };
