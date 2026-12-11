import type {
  ChangePlaylistFolder,
  PlaylistFolder,
  PlaylistFolders,
} from '@ValenceContracts/schemas/PlaylistFolder';

type FolderChanged =
  | { kind: 'changed'; folder: PlaylistFolder }
  | { kind: 'missing' }
  | { kind: 'loop' };

type PlaylistFolderStore = {
  read: (profileId: string) => Promise<PlaylistFolders>;
  create: (
    profileId: string,
    name: string,
    parentId: string | null,
  ) => Promise<PlaylistFolder | null>;
  change: (
    profileId: string,
    folderId: string,
    change: ChangePlaylistFolder,
  ) => Promise<FolderChanged>;
  remove: (profileId: string, folderId: string) => Promise<boolean>;
  file: (profileId: string, playlistId: string, folderId: string | null) => Promise<boolean>;
};

export type { FolderChanged, PlaylistFolderStore };
