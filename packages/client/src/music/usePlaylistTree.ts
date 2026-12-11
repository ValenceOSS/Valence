import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { playlistTreeOf } from '@ValenceClient/music/playlistTreeOf';
import type { PlaylistTree } from '@ValenceClient/music/PlaylistTree';

/**
 * This profile's playlists arranged in its folders, read again whenever the playlists are, with
 * whether either is still being read, so nothing says a folder is missing before the folders arrive.
 *
 * @returns The playlists in their folders, and whether the playlists are still being read.
 */
const usePlaylistTree = (): { tree: PlaylistTree; isReading: boolean } => {
  const playlists = useQuery(musicQueries.playlists());
  const folders = useQuery(musicQueries.playlistFolders());

  const tree = useMemo(
    () => playlistTreeOf(playlists.data ?? [], folders.data ?? { folders: [], filed: [] }),
    [playlists.data, folders.data],
  );

  return { tree, isReading: playlists.isPending || folders.isPending };
};

export { usePlaylistTree };
