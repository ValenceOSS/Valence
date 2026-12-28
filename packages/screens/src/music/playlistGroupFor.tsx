import {
  ListMusic as ListMusicFilledIcon,
  Plus as PlusFilledIcon,
} from '@keyline-icons/react/fill';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { addToPlaylist, createPlaylist } from '@ValenceClient/music/fetchPlaylists';
import type { MenuGroup } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';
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
 * @returns The group.
 */
const playlistGroupFor = (
  name: string,
  songIds: () => Promise<string[]>,
  playlists: MyPlaylists,
  open: (view: MusicView) => void,
): MenuGroup => {
  const withSongs = (then: (ids: string[]) => void) => {
    void songIds().then((ids) => {
      if (ids.length === 0) {
        failed(say('common.thereIsNothingInNameTo', { name }));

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
        icon: PlusFilledIcon,
        onChoose: () => {
          withSongs((mediaItemIds) => {
            void createPlaylist({ name, mediaItemIds }).then((made) => {
              playlists.changed();

              if (made === null) {
                failed(say('common.thatPlaylistCouldNotBeMade'));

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
        icon: ListMusicFilledIcon,
        onChoose: () => {
          withSongs((ids) => {
            void addToPlaylist(playlist.id, ids).then((isAdded) => {
              playlists.changed();

              if (isAdded) {
                worked(say('screens.music.playlistGroupFor.addedToName', { name: playlist.name }));
              } else {
                failed(say('common.thatCouldNotBeAddedTo', { name: playlist.name }));
              }
            });
          });
        },
      })),
    ],
  };
};

export { playlistGroupFor };
