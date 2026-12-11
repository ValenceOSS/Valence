import type { PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';

/**
 * Finds a folder anywhere among a profile's playlist folders, however deep it sits.
 *
 * @param folders - The folders at the top.
 * @param folderId - The folder.
 * @returns It, with what it holds, or nothing where it is not there.
 */
const findPlaylistFolder = (
  folders: readonly PlaylistTreeFolder[],
  folderId: string,
): PlaylistTreeFolder | null => {
  for (const one of folders) {
    if (one.folder.id === folderId) {
      return one;
    }

    const inside = findPlaylistFolder(one.folders, folderId);

    if (inside !== null) {
      return inside;
    }
  }

  return null;
};

export { findPlaylistFolder };
