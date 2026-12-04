import type { ReactNode } from 'react';

type AudioPlaces = {
  onAlbum: (albumId: string) => void;
  onArtist: (artistId: string) => void;
  onPlaylist: (playlistId: string) => void;
  onLiked: () => void;
  onMix: (mixId: string) => void;
  onBook: (bookId: string) => void;
  onPodcast: (showKey: string) => void;
  onAsk: (about: 'album' | 'book', id: string) => void;
};

type TheMusicProps = AudioPlaces & {
  header: ReactNode;
  onAllAlbums: () => void;
  onAllArtists: () => void;
  onAllCompilations?: () => void;
  onScrolled?: (isScrolled: boolean) => void;
};

export type { AudioPlaces, TheMusicProps };
