import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MissingSongToAsk = {
  key: string;
  song: PlaylistMissingSong;
  coverUrl: string | null;
};

export type { MissingSongToAsk };
