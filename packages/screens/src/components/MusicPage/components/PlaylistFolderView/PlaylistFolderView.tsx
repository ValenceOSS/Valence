import {
  ChevronRight as ChevronRightIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Plus as PlusIcon,
} from '@keyline-icons/react';
import { PlaylistDialog } from '@ValenceScreens/components/PlaylistDialog/PlaylistDialog';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Skeleton } from '@ValenceUI/Skeleton';
import { cn } from '@ValenceUI/cn';
import { NameDialog } from '@ValenceScreens/components/NameDialog/NameDialog';
import { PlaylistShelf } from '@ValenceScreens/components/PlaylistShelf/PlaylistShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { usePlaylistFolderEditing } from '@ValenceScreens/music/usePlaylistFolderEditing';
import type { PlaylistFolder } from '@ValenceContracts/schemas/PlaylistFolder';
import type { PlaylistFolderViewProps } from './PlaylistFolderView.types';
import { say } from '@ValenceI18n/say';

/**
 * One of somebody's folders of playlists, as a page: the way back up through the folders it sits
 * in, its name, and what can be done to it — a playlist or a folder made inside it, renaming it,
 * removing it,
 * which leaves everything it held where it sat — then the folders and playlists inside it, each
 * of which can be moved elsewhere from its menu.
 *
 * @param folderId - The folder.
 */
const PlaylistFolderView = ({ folderId }: PlaylistFolderViewProps) => {
  const editing = usePlaylistFolderEditing();
  const { open } = useMusicNavigation();
  const here = editing.findFolder(folderId);

  useLightTheMusic(null);

  if (editing.isReading) {
    return (
      <div className={cn('pt-6', MUSIC_LANES.page)}>
        <Skeleton
          label={say('screens.musicPage.playlistsView.readingYourPlaylists')}
          className="h-64 w-full"
        />
      </div>
    );
  }

  if (here === null) {
    return (
      <p className={cn('pt-10 text-text-muted', MUSIC_LANES.page)}>
        {say('error.music.noSuchPlaylistFolder')}
      </p>
    );
  }

  const trail: PlaylistFolder[] = [];

  for (
    let above = here.folder.parentId;
    above !== null;
    above = editing.findFolder(above)?.folder.parentId ?? null
  ) {
    const found = editing.findFolder(above);

    if (found === null) {
      break;
    }

    trail.unshift(found.folder);
  }

  const menu = (
    <div className="flex items-center gap-2">
      <ActionMenu
        label={say('screens.profileEditor.readProfileForm.new')}
        look="labelled"
        size="sm"
        align="end"
        trigger={
          <span className="flex items-center gap-1.5">
            {say('screens.profileEditor.readProfileForm.new')}
            <Icon of={PlusIcon} size={14} />
          </span>
        }
        groups={[editing.makingGroupFor(here.folder)]}
      />
      <ActionMenu
        label={say('common.moreForName', { name: here.folder.name })}
        trigger={<Icon of={MoreHorizontalIcon} size={20} />}
        groups={editing.managingGroupsFor(here.folder, () => {
          open(
            here.folder.parentId === null
              ? { kind: 'playlists' }
              : { kind: 'folder', id: here.folder.parentId },
          );
        })}
      />
    </div>
  );
  const isEmpty = here.folders.length === 0 && here.playlists.length === 0;

  return (
    <div className="flex flex-col gap-4 pt-6 pb-12">
      <nav
        aria-label={say('common.playlists')}
        className={cn(
          'flex flex-wrap items-center gap-1 text-sm text-text-muted',
          MUSIC_LANES.page,
        )}
      >
        <Button
          variant="subtle"
          size="none"
          hasTooltip={false}
          onClick={() => {
            open({ kind: 'playlists' });
          }}
        >
          {say('common.playlists')}
        </Button>
        {trail.map((folder) => (
          <span key={folder.id} className="flex items-center gap-1">
            <Icon of={ChevronRightIcon} size={14} className="rtl:-scale-x-100" />
            <Button
              variant="subtle"
              size="none"
              hasTooltip={false}
              onClick={() => {
                open({ kind: 'folder', id: folder.id });
              }}
            >
              {folder.name}
            </Button>
          </span>
        ))}
      </nav>

      {isEmpty ? (
        <section className={cn('flex flex-col gap-3', MUSIC_LANES.page)}>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text">{here.folder.name}</h1>
            {menu}
          </div>
          <p className="text-sm text-text-muted">
            {say('screens.music.playlistFolders.nothingInThisFolderYet')}
          </p>
        </section>
      ) : (
        <PlaylistShelf
          heading={here.folder.name}
          layout="grid"
          folders={here.folders}
          playlists={here.playlists}
          folderMenuFor={(folder) => editing.folderGroupsFor(folder)}
          playlistMenuFor={(playlist) => [editing.moveGroupFor(playlist.id)]}
          action={menu}
        />
      )}

      <NameDialog {...editing.dialog} />

      <PlaylistDialog {...editing.playlistDialog} />
    </div>
  );
};

PlaylistFolderView.displayName = 'PlaylistFolderView';

export { PlaylistFolderView };
