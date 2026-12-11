import type { PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';
import type { MusicItem } from '@ValenceTv/music/MusicItem';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * A folder of playlists as a tile: its name, how many playlists it holds all the way down, and a
 * folder in place of a cover. Choosing it opens it where it stands.
 *
 * @param one - The folder, with what it holds.
 * @param onOpen - Opens it.
 * @returns The tile's item.
 */
const folderItem = (one: PlaylistTreeFolder, onOpen: (folderId: string) => void): MusicItem => ({
  kind: 'folder',
  id: one.folder.id,
  title: one.folder.name,
  detail: sayCount('common.count.playlists', one.count),
  art: null,
  view: null,
  act: () => {
    onOpen(one.folder.id);
  },
});

export { folderItem };
