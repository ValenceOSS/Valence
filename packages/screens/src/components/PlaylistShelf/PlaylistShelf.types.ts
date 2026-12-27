import type { ReactNode } from 'react';
import type { MusicShelfLayout } from '@ValenceScreens/components/MusicShelf/MusicShelf.types';
import type { MusicTileProps } from '@ValenceScreens/components/MusicTile/MusicTile.types';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistFolder } from '@ValenceContracts/schemas/PlaylistFolder';
import type { PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';
import type { MenuGroup } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';

type PlaylistShelfProps = {
  heading: string;
  about?: string | undefined;
  playlists: readonly PlaylistSummary[];
  layout?: MusicShelfLayout;
  leading?: MusicTileProps;
  folders?: readonly PlaylistTreeFolder[];
  folderMenuFor?: (folder: PlaylistFolder) => MenuGroup[];
  playlistMenuFor?: (playlist: PlaylistSummary) => MenuGroup[];
  action?: ReactNode;
};

export type { PlaylistShelfProps };
