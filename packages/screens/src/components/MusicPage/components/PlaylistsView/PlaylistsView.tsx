import { useState } from 'react';
import {
  Download as ImportIcon,
  FolderPlus as FolderPlusIcon,
  ListFilter as ListFilterIcon,
  Plus as PlusIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Skeleton } from '@ValenceUI/Skeleton';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { NameDialog } from '@ValenceScreens/components/NameDialog/NameDialog';
import { usePlaylistFolderEditing } from '@ValenceScreens/music/usePlaylistFolderEditing';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import { PlaylistDialog } from '@ValenceScreens/components/PlaylistDialog/PlaylistDialog';
import { ImportPlaylistDialog } from '@ValenceScreens/components/ImportPlaylistDialog/ImportPlaylistDialog';
import { PlaylistShelf } from '@ValenceScreens/components/PlaylistShelf/PlaylistShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { useLikedSongsTile } from '@ValenceScreens/music/useLikedSongsTile';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { say } from '@ValenceI18n/say';

/**
 * Somebody's playlists, with their liked songs at the front, then their folders of playlists, and a
 * way to start a new one — by hand, or smart, filled from rules, where the server can — or a new
 * folder; then whatever the rest of the household has shared with them. A playlist filed in a folder
 * is shown in its folder rather than here, and any playlist can be moved into one from its menu.
 */
const PlaylistsView = () => {
  const [making, setMaking] = useState<'byHand' | 'smart' | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const canMakeSmart = useServerHas('library.smartLists') === true;
  const editing = usePlaylistFolderEditing();
  const liked = useLikedSongsTile();
  const { open } = useMusicNavigation();
  const mine = editing.tree.playlists.filter((playlist) => playlist.isMine);
  const shared = editing.tree.playlists.filter((playlist) => !playlist.isMine);
  const moveMenuFor = (playlist: PlaylistSummary) => [editing.moveGroupFor(playlist.id)];

  useLightTheMusic(null);

  return (
    <div className="flex flex-col gap-12 pt-6 pb-12">
      {editing.isReading ? (
        <div className={MUSIC_LANES.page}>
          <Skeleton
            label={say('screens.musicPage.playlistsView.readingYourPlaylists')}
            className="h-64 w-full"
          />
        </div>
      ) : (
        <>
          <PlaylistShelf
            heading={say('common.playlists')}
            layout="grid"
            playlists={mine}
            leading={liked}
            folders={editing.tree.folders}
            folderMenuFor={(folder) => editing.folderGroupsFor(folder)}
            playlistMenuFor={moveMenuFor}
            action={
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMaking('byHand');
                  }}
                >
                  <Icon of={PlusIcon} size={16} />
                  {say('common.newPlaylist')}
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    editing.startNewFolder(null);
                  }}
                >
                  <Icon of={FolderPlusIcon} size={16} />
                  {say('common.newFolder')}
                </Button>

                {canMakeSmart ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setMaking('smart');
                    }}
                  >
                    <Icon of={ListFilterIcon} size={16} />
                    {say('common.newSmartPlaylist')}
                  </Button>
                ) : null}

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setIsImporting(true);
                  }}
                >
                  <Icon of={ImportIcon} size={16} />
                  {say('screens.playlistImport.importAPlaylist')}
                </Button>
              </div>
            }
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
