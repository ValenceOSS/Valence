import type { MusicSongSort } from '@ValenceContracts/schemas/MusicSongs';

type SongsWanted = {
  sort: MusicSongSort;
  order: 'asc' | 'desc';
  q: string;
  genre: string | null;
  isLiked: boolean;
  quality: 'lossless' | 'lossy' | null;
};

export type { SongsWanted };
