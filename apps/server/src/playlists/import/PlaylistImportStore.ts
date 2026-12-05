import type { PlaylistImportSource } from '@ValenceContracts/schemas/PlaylistImportSource';

type PlaylistImportStore = {
  read: (playlistId: string) => Promise<{ source: PlaylistImportSource; syncedAt: Date } | null>;
  keep: (playlistId: string, source: PlaylistImportSource) => Promise<void>;
};

export type { PlaylistImportStore };
