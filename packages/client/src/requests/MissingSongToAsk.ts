import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MissingSongToAsk = {
  key: string;
  song: PlaylistMissingSong;
  coverUrl: string | null;
  albumKey: string;
};

export type { MissingSongToAsk };
