import type { PlaylistImportSource } from '@ValenceContracts/schemas/PlaylistImportSource';

type PlaylistImportStore = {
  read: (playlistId: string) => Promise<{ source: PlaylistImportSource; syncedAt: Date } | null>;
  keep: (playlistId: string, source: PlaylistImportSource, isFollowed?: boolean) => Promise<void>;
  follow: (playlistId: string) => Promise<void>;
  playlistsFrom: (source: PlaylistImportSource) => Promise<string[]>;
};

export type { PlaylistImportStore };
