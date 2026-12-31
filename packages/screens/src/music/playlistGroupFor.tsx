import {
  ListMusic as ListMusicFilledIcon,
  Plus as PlusFilledIcon,
} from "@keyline-icons/react/fill";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { addToPlaylist, createPlaylist } from "@ValenceClient/music/fetchPlaylists";
import type { MenuGroup } from "@ValenceScreens/components/GroupedMenu/GroupedMenu.types";
import type { MusicView } from "@ValenceClient/music/musicView";
import type { MyPlaylists } from "@ValenceClient/music/useMyPlaylists.types";
import { t } from "@ValenceI18n/t";

const MOST_AT_ONCE = 500;

/**
 * The menu's "Add to playlist" group for a song or a whole set of them: a new playlist named after
 * it, which is then opened, or any of this profile's own.
 *
 * @param name - What is being added, which names a new playlist.
 * @param songIds - Reads the songs to add, only once a playlist is chosen.
 * @param playlists - This profile's playlists.
 * @param open - Opens a page of the music section.
 * @param where - The toaster to say how it went in, where that is not the page's own.
 * @returns The group.
 */
const playlistGroupFor = (
  name: string,
  songIds: () => Promise<string[]>,
  playlists: MyPlaylists,
  open: (view: MusicView) => void,
  where?: string,
): MenuGroup => {
  const told = where === undefined ? [] : [{ where }];
  const withSongs = (then: (ids: string[]) => void) => {
    void songIds().then((ids) => {
      if (ids.length === 0) {
        failed(t("common.thereIsNothingInNameTo", { name }), ...told);

        return;
      }

      then(ids.slice(0, MOST_AT_ONCE));
    });
  };

  return {
    name: t("common.addToPlaylist"),
    items: [
      {
        id: "new",
        label: t("common.newPlaylist"),
        icon: PlusFilledIcon,
        onChoose: () => {
          withSongs((mediaItemIds) => {
            void createPlaylist({ name, mediaItemIds }).then((made) => {
              playlists.changed();

              if (made === null) {
                failed(t("common.thatPlaylistCouldNotBeMade"), ...told);

                return;
              }

              open({ kind: "playlist", id: made.id });
            });
          });
        },
      },
      ...playlists.mine.map((playlist) => ({
        id: `playlist-${playlist.id}`,
        label: playlist.name,
        icon: ListMusicFilledIcon,
        onChoose: () => {
          withSongs((ids) => {
            void addToPlaylist(playlist.id, ids).then((isAdded) => {
              playlists.changed();

              if (isAdded) {
                worked(
                  t("screens.music.playlistGroupFor.addedToName", { name: playlist.name }),
                  ...told,
                );
              } else {
                failed(t("common.thatCouldNotBeAddedTo", { name: playlist.name }), ...told);
              }
            });
          });
        },
      })),
    ],
  };
};

export { playlistGroupFor };
