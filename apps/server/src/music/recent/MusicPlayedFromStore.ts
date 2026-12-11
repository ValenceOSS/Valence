import type { MusicPlayedFrom } from '@ValenceContracts/schemas/MusicPlayedFrom';

type MusicPlayedFromStore = {
  record: (profileId: string, from: MusicPlayedFrom, playedAtMs?: number) => Promise<void>;
  list: (profileId: string, limit: number) => Promise<MusicPlayedFrom[]>;
};

export type { MusicPlayedFromStore };
