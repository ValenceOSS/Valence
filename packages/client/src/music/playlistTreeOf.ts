import type { PlaylistFolders } from '@ValenceContracts/schemas/PlaylistFolder';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistTree, PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';

/**
 * Arranges a profile's playlists in its folders: each folder holding the folders inside it, by
 * name, and the playlists filed in it, in the order they came, with how many playlists it holds all
 * the way down; and whatever is filed nowhere at the top. A playlist filed in a folder that is gone,
 * or that the profile can no longer see, is left where it can be found: at the top, or out of it.
 *
 * @param playlists - Every playlist the profile sees, in the order to show them.
 * @param arranged - The profile's folders, and where each filed playlist is.
 * @returns The playlists in their folders.
 */
const playlistTreeOf = (
  playlists: readonly PlaylistSummary[],
  arranged: PlaylistFolders,
): PlaylistTree => {
  const known = new Set(arranged.folders.map((folder) => folder.id));
  const filedIn = new Map(
    arranged.filed.flatMap((filing) =>
      known.has(filing.folderId) ? [[filing.playlistId, filing.folderId] as const] : [],
    ),
  );
  const byName = [...arranged.folders].sort((left, right) => left.name.localeCompare(right.name));

  const grow = (parentId: string | null, above: ReadonlySet<string>): PlaylistTreeFolder[] =>
    byName
      .filter((folder) => folder.parentId === parentId && !above.has(folder.id))
      .map((folder) => {
        const folders = grow(folder.id, new Set([...above, folder.id]));
        const inside = playlists.filter((playlist) => filedIn.get(playlist.id) === folder.id);

        return {
          folder,
          folders,
          playlists: inside,
          count: inside.length + folders.reduce((sum, one) => sum + one.count, 0),
        };
      });

  return {
    folders: grow(null, new Set()),
    playlists: playlists.filter((playlist) => !filedIn.has(playlist.id)),
  };
};

export { playlistTreeOf };
