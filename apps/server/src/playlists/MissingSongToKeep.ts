import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';

type MissingSongToKeep = PlaylistMissingSong & {
  albumType?: 'single' | 'ep';
  seconds?: number;
};

export type { MissingSongToKeep };
