import {
  ListMusic as ListMusicFilledIcon,
  Plus as PlusFilledIcon,
} from '@keyline-icons/react/fill';
import { Icon } from '@ValenceUI/Icon';
import { notify } from '@ValenceUI/notify';
import { addToPlaylist, createPlaylist } from '@ValenceClient/music/fetchPlaylists';
import type { ActionMenuGroup } from '@ValenceUI/ActionMenu.types';
import type { MusicView } from '@ValenceClient/music/musicView';
import type { MyPlaylists } from '@ValenceClient/music/useMyPlaylists.types';
import { say } from '@ValenceI18n/say';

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
): ActionMenuGroup => {
  const told = where === undefined ? [] : [{ where }];
  const withSongs = (then: (ids: string[]) => void) => {
    void songIds().then((ids) => {
      if (ids.length === 0) {
        notify.failed(say('common.thereIsNothingInNameTo', { name }), ...told);

        return;
      }

      then(ids.slice(0, MOST_AT_ONCE));
    });
  };

  return {
    name: say('common.addToPlaylist'),
    items: [
      {
        id: 'new',
        label: say('common.newPlaylist'),
        icon: <Icon of={PlusFilledIcon} size={16} />,
        onChoose: () => {
          withSongs((mediaItemIds) => {
            void createPlaylist({ name, mediaItemIds }).then((made) => {
              playlists.changed();

              if (made === null) {
                notify.failed(say('common.thatPlaylistCouldNotBeMade'), ...told);

                return;
              }

              open({ kind: 'playlist', id: made.id });
            });
          });
        },
      },
      ...playlists.mine.map((playlist) => ({
        id: `playlist-${playlist.id}`,
        label: playlist.name,
        icon: <Icon of={ListMusicFilledIcon} size={16} />,
        onChoose: () => {
          withSongs((ids) => {
            void addToPlaylist(playlist.id, ids).then((isAdded) => {
              playlists.changed();

              if (isAdded) {
                notify.worked(
                  say('screens.music.playlistGroupFor.addedToName', { name: playlist.name }),
                  ...told,
                );
              } else {
                notify.failed(
                  say('common.thatCouldNotBeAddedTo', { name: playlist.name }),
                  ...told,
                );
              }
            });
          });
        },
      })),
    ],
  };
};

export { playlistGroupFor };
