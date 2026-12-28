import { useState } from 'react';
import {
  Download as ImportIcon,
  FolderPlus as FolderPlusIcon,
  ListFilter as ListFilterIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
} from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { GroupedMenu } from '@ValenceScreens/components/GroupedMenu/GroupedMenu';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { NameDialog } from '@ValenceScreens/components/NameDialog/NameDialog';
import { usePlaylistFolderEditing } from '@ValenceScreens/music/usePlaylistFolderEditing';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistTreeFolder } from '@ValenceClient/music/PlaylistTree';
import { PlaylistDialog } from '@ValenceScreens/components/PlaylistDialog/PlaylistDialog';
import { ImportPlaylistDialog } from '@ValenceScreens/components/ImportPlaylistDialog/ImportPlaylistDialog';
import { PlaylistShelf } from '@ValenceScreens/components/PlaylistShelf/PlaylistShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { useLikedSongsTile } from '@ValenceScreens/music/useLikedSongsTile';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { MusicTopBar } from '@ValenceScreens/components/MusicTopBar/MusicTopBar';

/**
 * Every playlist filed anywhere in some folders, those in the folders inside them too.
 *
 * @param folders - The folders.
 * @returns Their playlists.
 */
const filedIn = (folders: readonly PlaylistTreeFolder[]): PlaylistSummary[] =>
  folders.flatMap((one) => [...one.playlists, ...filedIn(one.folders)]);

/**
 * Some folders and every folder inside them.
 *
 * @param folders - The folders.
 * @returns All of them, in one list.
 */
const foldersIn = (folders: readonly PlaylistTreeFolder[]): PlaylistTreeFolder[] =>
  folders.flatMap((one) => [one, ...foldersIn(one.folders)]);

/**
 * Somebody's playlists, with their liked songs at the front, then their folders of playlists, and a
 * way to start a new one — by hand, or smart, filled from rules, where the server can — or a new
 * folder; then whatever the rest of the household has shared with them. A playlist filed in a folder
 * is shown in its folder rather than here, and any playlist can be moved into one from its menu.
 * Typing narrows them, and the folders, to the names that hold what is typed.
 */
const PlaylistsView = () => {
  const [making, setMaking] = useState<'byHand' | 'smart' | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const canMakeSmart = useServerHas('library.smartLists') === true;
  const editing = usePlaylistFolderEditing();
  const liked = useLikedSongsTile();
  const { open } = useMusicNavigation();
  const [typed, setTyped] = useState('');
  const wanted = typed.trim().toLocaleLowerCase();
  const isSearching = wanted !== '';
  const holds = (name: string) => name.toLocaleLowerCase().includes(wanted);
  const shown = isSearching
    ? [...editing.tree.playlists, ...filedIn(editing.tree.folders)].filter((playlist) =>
        holds(playlist.name),
      )
    : editing.tree.playlists;
  const mine = shown.filter((playlist) => playlist.isMine);
  const shared = shown.filter((playlist) => !playlist.isMine);
  const folders = isSearching
    ? foldersIn(editing.tree.folders).filter((one) => holds(one.folder.name))
    : editing.tree.folders;
  const moveMenuFor = (playlist: PlaylistSummary) => [editing.moveGroupFor(playlist.id)];

  useLightTheMusic(null);

  return (
    <div className="flex flex-col gap-6 pb-12">
      <MusicTopBar
        count={sayCount('common.count.playlists', mine.length)}
        end={
          <GroupedMenu
            label={say('screens.profileEditor.readProfileForm.new')}
            variant="secondary"
            size="sm"
            icon={PlusIcon}
            align="end"
            groups={[
              {
                items: [
                  {
                    id: 'new-playlist',
                    label: say('common.newPlaylist'),
                    icon: PlusIcon,
                    onChoose: () => {
                      setMaking('byHand');
                    },
                  },
                  ...(canMakeSmart
                    ? [
                        {
                          id: 'new-smart-playlist',
                          label: say('common.newSmartPlaylist'),
                          icon: ListFilterIcon,
                          onChoose: () => {
                            setMaking('smart');
                          },
                        },
                      ]
                    : []),
                  {
                    id: 'new-folder',
                    label: say('common.newFolder'),
                    icon: FolderPlusIcon,
                    onChoose: () => {
                      editing.startNewFolder(null);
                    },
                  },
                ],
              },
              {
                items: [
                  {
                    id: 'import',
                    label: say('screens.playlistImport.importAPlaylist'),
                    icon: ImportIcon,
                    onChoose: () => {
                      setIsImporting(true);
                    },
                  },
                ],
              },
            ]}
          >
            {say('screens.profileEditor.readProfileForm.new')}
          </GroupedMenu>
        }
      >
        <Field
          label={say('screens.musicPage.playlistsView.searchPlaylists')}
          hideLabel
          className="w-full sm:w-64 sm:flex-none"
        >
          <Input
            type="search"
            size="sm"
            icon={SearchIcon}
            value={typed}
            placeholder={say('screens.musicPage.playlistsView.searchPlaylists')}
            onValueChange={setTyped}
          />
        </Field>
      </MusicTopBar>
      {editing.isReading ? (
        <div className={MUSIC_LANES.page}>
          <Skeleton
            label={say('screens.musicPage.playlistsView.readingYourPlaylists')}
            className="h-64 w-full"
          />
        </div>
      ) : isSearching && mine.length + shared.length + folders.length === 0 ? (
        <EmptyState icon={SearchIcon} title={say('common.nothingMatchesThat')} />
      ) : (
        <>
          <PlaylistShelf
            heading={say('common.playlists')}
            layout="page"
            playlists={mine}
            {...(isSearching ? {} : { leading: liked })}
            folders={folders}
            folderMenuFor={(folder) => editing.folderGroupsFor(folder)}
            playlistMenuFor={moveMenuFor}
          />

          <PlaylistShelf
            heading={say('common.sharedWithYou')}
            layout="grid"
            playlists={shared}
            playlistMenuFor={moveMenuFor}
          />
        </>
      )}

      <PlaylistDialog
        isOpen={making !== null}
        isSmart={making === 'smart'}
        onClose={() => {
          setMaking(null);
        }}
        onSaved={(playlistId) => {
          open({ kind: 'playlist', id: playlistId });
        }}
      />

      <NameDialog {...editing.dialog} />

      <PlaylistDialog {...editing.playlistDialog} />

      <ImportPlaylistDialog
        isOpen={isImporting}
        onClose={() => {
          setIsImporting(false);
        }}
        onImported={(playlistId) => {
          open({ kind: 'playlist', id: playlistId });
        }}
      />
    </div>
  );
};

PlaylistsView.displayName = 'PlaylistsView';

export { PlaylistsView };
