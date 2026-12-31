import { MoreHorizontal as MoreHorizontalIcon, Plus as PlusIcon } from "@keyline-icons/react";
import { PlaylistDialog } from "@ValenceScreens/components/PlaylistDialog/PlaylistDialog";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Breadcrumbs } from "@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";
import { cn } from "@ValenceLabs/core/functions/cn";
import { NameDialog } from "@ValenceScreens/components/NameDialog/NameDialog";
import { PlaylistShelf } from "@ValenceScreens/components/PlaylistShelf/PlaylistShelf";
import { MUSIC_LANES } from "@ValenceScreens/music/musicLanes";
import { useLightTheMusic } from "@ValenceScreens/music/useLightTheMusic";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { usePlaylistFolderEditing } from "@ValenceScreens/music/usePlaylistFolderEditing";
import type { PlaylistFolder } from "@ValenceContracts/schemas/PlaylistFolder";
import type { PlaylistFolderViewProps } from "@ValenceScreens/components/MusicPage/components/PlaylistFolderView/PlaylistFolderView.types";
import { t } from "@ValenceI18n/t";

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
      <div className={cn("pt-6", MUSIC_LANES.page)}>
        <Skeleton
          label={t("screens.musicPage.playlistsView.readingYourPlaylists")}
          className="h-64 w-full"
        />
      </div>
    );
  }

  if (here === null) {
    return (
      <p className={cn("pt-10 text-muted", MUSIC_LANES.page)}>
        {t("error.music.noSuchPlaylistFolder")}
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
      <GroupedMenu
        label={t("screens.profileEditor.readProfileForm.new")}
        variant="secondary"
        icon={PlusIcon}
        groups={[editing.makingGroupFor(here.folder)]}
      >
        {t("screens.profileEditor.readProfileForm.new")}
      </GroupedMenu>
      <GroupedMenu
        label={t("common.moreForName", { name: here.folder.name })}
        icon={MoreHorizontalIcon}
        groups={editing.managingGroupsFor(here.folder, () => {
          open(
            here.folder.parentId === null
              ? { kind: "playlists" }
              : { kind: "folder", id: here.folder.parentId },
          );
        })}
      />
    </div>
  );
  const isEmpty = here.folders.length === 0 && here.playlists.length === 0;

  return (
    <div className="flex flex-col gap-4 pt-6 pb-12">
      <Breadcrumbs
        label={t("common.playlists")}
        size="sm"
        crumbs={[
          { value: "playlists", label: t("common.playlists") },
          ...trail.map((folder) => ({ value: folder.id, label: folder.name })),
          { value: here.folder.id, label: here.folder.name },
        ]}
        onNavigate={(value) => {
          open(value === "playlists" ? { kind: "playlists" } : { kind: "folder", id: value });
        }}
        className={MUSIC_LANES.page}
      />

      {isEmpty ? (
        <section className={cn("flex flex-col gap-3", MUSIC_LANES.page)}>
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text">{here.folder.name}</h1>
            {menu}
          </div>
          <p className="text-sm text-muted">
            {t("screens.music.playlistFolders.nothingInThisFolderYet")}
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

PlaylistFolderView.displayName = "PlaylistFolderView";

export { PlaylistFolderView };
