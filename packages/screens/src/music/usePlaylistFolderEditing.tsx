import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Folder as FolderFilledIcon,
  FolderMinus as FolderMinusFilledIcon,
  FolderPlus as FolderPlusFilledIcon,
  ListFilter as ListFilterFilledIcon,
  Pen as PenFilledIcon,
  Plus as PlusFilledIcon,
} from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { notify } from '@ValenceUI/notify';
import {
  changePlaylistFolder,
  createPlaylistFolder,
  filePlaylist,
  removePlaylistFolder,
} from '@ValenceClient/music/fetchPlaylistFolders';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { usePlaylistTree } from '@ValenceClient/music/usePlaylistTree';
import { findPlaylistFolder } from '@ValenceClient/music/findPlaylistFolder';
import type { ActionMenuGroup } from '@ValenceUI/ActionMenu.types';
import type { PlaylistFolder } from '@ValenceContracts/schemas/PlaylistFolder';
import type { PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';
import type { NameDialogProps } from '@ValenceScreens/components/NameDialog/NameDialog.types';
import type { PlaylistDialogProps } from '@ValenceScreens/components/PlaylistDialog/PlaylistDialog.types';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { say } from '@ValenceI18n/say';

const LONGEST_NAME = 100;

type Naming =
  | { kind: 'new'; parentId: string | null; filing: string | null }
  | { kind: 'rename'; folder: PlaylistFolder };

/**
 * Lays every folder out in the order the tree shows them, each with the folder it sits in.
 *
 * @param folders - The folders at one level.
 * @param parent - The folder they sit in, or nothing at the top.
 * @returns Every folder, the ones inside each after it.
 */
const flattened = (
  folders: readonly PlaylistTreeFolder[],
  parent: PlaylistFolder | null,
): { folder: PlaylistFolder; parent: PlaylistFolder | null }[] =>
  folders.flatMap((one) => [{ folder: one.folder, parent }, ...flattened(one.folders, one.folder)]);

/**
 * Making, renaming, removing and filing into a profile's playlist folders, the same wherever
 * playlists are shown: the menu of a folder, which also starts a new playlist — by hand, or smart
 * where the server can — that lands in it, the part of a playlist's menu that moves it into one,
 * filing a playlist dropped on a folder, and the dialogs that name a folder and make a playlist. Each change reads the
 * playlists again, so every list of them shows it at once.
 *
 * @returns The playlists in their folders, what can be done to them, and the naming dialog.
 */
const usePlaylistFolderEditing = () => {
  const cache = useQueryClient();
  const { tree, isReading } = usePlaylistTree();
  const [naming, setNaming] = useState<Naming | null>(null);
  const [makingIn, setMakingIn] = useState<{ folder: PlaylistFolder; isSmart: boolean } | null>(
    null,
  );
  const { open } = useMusicNavigation();
  const canMakeSmart = useServerHas('library.smartLists') === true;
  const every = flattened(tree.folders, null);
  const folderOf = (playlistId: string) =>
    every.find(({ folder }) =>
      (findPlaylistFolder(tree.folders, folder.id)?.playlists ?? []).some(
        (one) => one.id === playlistId,
      ),
    )?.folder ?? null;

  const reread = () => cache.invalidateQueries({ queryKey: musicQueries.playlistsKey });

  const file = async (playlistId: string, folder: PlaylistFolder | null) => {
    if ((folderOf(playlistId)?.id ?? null) === (folder?.id ?? null)) {
      return;
    }

    const isFiled = await filePlaylist(playlistId, folder?.id ?? null);

    await reread();

    if (!isFiled) {
      notify.failed(say('common.thatCouldNotBeSavedTryAgain'));
    } else if (folder !== null) {
      notify.worked(say('screens.music.playlistFolders.movedToName', { name: folder.name }));
    }
  };

  const remove = async (folder: PlaylistFolder): Promise<boolean> => {
    const isRemoved = await removePlaylistFolder(folder.id);

    await reread();

    if (isRemoved) {
      notify.worked(say('common.removedName', { name: folder.name }));
    } else {
      notify.failed(say('common.thatCouldNotBeSavedTryAgain'));
    }

    return isRemoved;
  };

  const save = async (name: string): Promise<boolean> => {
    if (naming === null) {
      return false;
    }

    if (naming.kind === 'rename') {
      const changed = await changePlaylistFolder(naming.folder.id, { name });

      await reread();

      return changed !== null;
    }

    const made = await createPlaylistFolder(name, naming.parentId);
    const isFiled =
      made === null || naming.filing === null ? true : await filePlaylist(naming.filing, made.id);

    await reread();

    if (!isFiled) {
      notify.failed(say('common.thatCouldNotBeSavedTryAgain'));
    }

    return made !== null;
  };

  const dialog: NameDialogProps = {
    title:
      naming?.kind === 'rename'
        ? say('screens.music.playlistFolders.renameFolder')
        : say('common.newFolder'),
    initialName: naming?.kind === 'rename' ? naming.folder.name : '',
    longest: LONGEST_NAME,
    isOpen: naming !== null,
    onClose: () => {
      setNaming(null);
    },
    onSave: save,
  };

  const playlistDialog: PlaylistDialogProps = {
    isOpen: makingIn !== null,
    isSmart: makingIn?.isSmart === true,
    onClose: () => {
      setMakingIn(null);
    },
    onSaved: (playlistId) => {
      const folder = makingIn?.folder ?? null;

      void (folder === null ? Promise.resolve(true) : filePlaylist(playlistId, folder.id)).then(
        async (isFiled) => {
          await reread();

          if (!isFiled) {
            notify.failed(say('common.thatCouldNotBeSavedTryAgain'));
          }
        },
      );
      open({ kind: 'playlist', id: playlistId });
    },
  };

  const moveGroupFor = (playlistId: string): ActionMenuGroup => {
    const current = folderOf(playlistId);

    return {
      name: say('screens.music.playlistFolders.moveToFolder'),
      items: [
        {
          id: 'new-folder',
          label: say('common.newFolder'),
          icon: <Icon of={FolderPlusFilledIcon} size={16} />,
          onChoose: () => {
            setNaming({ kind: 'new', parentId: null, filing: playlistId });
          },
        },
        ...every.map(({ folder, parent }) => ({
          id: `folder-${folder.id}`,
          label: folder.name,
          icon: <Icon of={FolderFilledIcon} size={16} />,
          isCurrent: current?.id === folder.id,
          ...(parent === null
            ? {}
            : { detail: say('screens.music.playlistFolders.inName', { name: parent.name }) }),
          onChoose: () => {
            void file(playlistId, folder);
          },
        })),
        ...(current === null
          ? []
          : [
              {
                id: 'out',
                label: say('screens.music.playlistFolders.removeFromFolder'),
                icon: <Icon of={FolderMinusFilledIcon} size={16} />,
                onChoose: () => {
                  void file(playlistId, null);
                },
              },
            ]),
      ],
    };
  };

  const makingGroupFor = (folder: PlaylistFolder): ActionMenuGroup => ({
    items: [
      {
        id: 'new-playlist',
        label: say('common.newPlaylist'),
        icon: <Icon of={PlusFilledIcon} size={16} />,
        onChoose: () => {
          setMakingIn({ folder, isSmart: false });
        },
      },
      ...(canMakeSmart
        ? [
            {
              id: 'new-smart-playlist',
              label: say('common.newSmartPlaylist'),
              icon: <Icon of={ListFilterFilledIcon} size={16} />,
              onChoose: () => {
                setMakingIn({ folder, isSmart: true });
              },
            },
          ]
        : []),
      {
        id: 'new-inside',
        label: say('common.newFolder'),
        icon: <Icon of={FolderPlusFilledIcon} size={16} />,
        onChoose: () => {
          setNaming({ kind: 'new', parentId: folder.id, filing: null });
        },
      },
    ],
  });

  const managingGroupsFor = (folder: PlaylistFolder, onRemoved?: () => void): ActionMenuGroup[] => [
    {
      items: [
        {
          id: 'rename',
          label: say('screens.music.playlistFolders.renameFolder'),
          icon: <Icon of={PenFilledIcon} size={16} />,
          onChoose: () => {
            setNaming({ kind: 'rename', folder });
          },
        },
      ],
    },
    {
      items: [
        {
          id: 'remove',
          label: say('screens.music.playlistFolders.removeFolder'),
          icon: <Icon of={FolderMinusFilledIcon} size={16} />,
          onChoose: () => {
            void remove(folder).then((isRemoved) => {
              if (isRemoved) {
                onRemoved?.();
              }
            });
          },
        },
      ],
    },
  ];

  return {
    tree,
    isReading,
    dialog,
    playlistDialog,
    findFolder: (folderId: string) => findPlaylistFolder(tree.folders, folderId),
    startNewFolder: (parentId: string | null) => {
      setNaming({ kind: 'new', parentId, filing: null });
    },
    file,
    moveGroupFor,
    makingGroupFor,
    managingGroupsFor,
    folderGroupsFor: (folder: PlaylistFolder, onRemoved?: () => void): ActionMenuGroup[] => [
      makingGroupFor(folder),
      ...managingGroupsFor(folder, onRemoved),
    ],
  };
};

export { usePlaylistFolderEditing };
