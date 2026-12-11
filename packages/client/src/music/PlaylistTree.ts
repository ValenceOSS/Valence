import type { PlaylistFolder } from '@ValenceContracts/schemas/PlaylistFolder';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';

type PlaylistTreeFolder = {
  folder: PlaylistFolder;
  folders: PlaylistTreeFolder[];
  playlists: PlaylistSummary[];
  count: number;
};

type PlaylistTree = {
  folders: PlaylistTreeFolder[];
  playlists: PlaylistSummary[];
};

export type { PlaylistTree, PlaylistTreeFolder };
