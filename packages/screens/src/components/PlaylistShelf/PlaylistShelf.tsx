import { fetchPlaylist } from '@ValenceClient/music/fetchPlaylists';
import { MusicTile } from '@ValenceScreens/components/MusicTile/MusicTile';
import { CoverOrigin } from '@ValenceScreens/components/CoverOrigin/CoverOrigin';
import { takeOffCover } from '@ValenceScreens/music/coverFlight';
import { PlaylistArt } from '@ValenceScreens/components/PlaylistArt/PlaylistArt';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useMyPlaylists } from '@ValenceClient/music/useMyPlaylists';
import { musicMenuFor } from '@ValenceScreens/music/musicMenuFor';
import { MusicShelf } from '@ValenceScreens/components/MusicShelf/MusicShelf';
import { isPlayingFrom } from '@ValenceScreens/music/isPlayingFrom';
import type { PlaylistSummary } from '@ValenceContracts/schemas/Playlist';
import type { PlaylistShelfProps } from './PlaylistShelf.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * The line under a playlist's name: whose it is where it is somebody else's, and how much is in it,
 * the songs the library does not have counted with the rest.
 *
 * @param playlist - The playlist.
 * @returns The line.
 */
const describePlaylist = (playlist: PlaylistSummary): string =>
  [
    playlist.isMine
      ? null
      : playlist.owner === null
        ? say('screens.playlistShelf.byARemovedProfile')
        : say('screens.playlistShelf.byOwner', { owner: playlist.owner.name }),
    sayCount('common.count.items', playlist.entryCount + playlist.missingCount),
  ]
    .filter((part) => part !== null)
    .join(' · ');

/**
 * A shelf of playlists under it, each opening its page or playing straight away — or
 * nothing at all where there are none.
 *
 * @param about - One line under the heading saying what the shelf holds and why.
 * @param heading - What the playlists are.
 * @param playlists - The playlists.
 * @param layout - A rail to page through, or a grid that wraps, for a page that is only this.
 * @param action - Anything to do with the whole shelf, beside its heading.
 * @param leading - A tile to put before the playlists, such as somebody's liked songs.
 */
const PlaylistShelf = ({
  heading,
  about,
  playlists,
  layout = 'rail',
  leading,
  action,
}: PlaylistShelfProps) => {
  const { open } = useMusicNavigation();
  const { state, player } = useMusicPlayer();
  const addingTo = useMyPlaylists();

  if (playlists.length === 0 && leading === undefined) {
    return null;
  }

  return (
    <MusicShelf
      heading={heading}
      about={about}
      layout={layout}
      action={action}
      tiles={[
        ...(leading === undefined ? [] : [{ key: 'leading', tile: <MusicTile {...leading} /> }]),
        ...playlists.map((playlist) => ({
          key: playlist.id,
          tile: (
            <MusicTile
              title={playlist.name}
              detail={describePlaylist(playlist)}
              artwork={
                <CoverOrigin name={`playlist:${playlist.id}`}>
                  <PlaylistArt playlist={playlist} className="w-full" />
                </CoverOrigin>
              }
              onOpen={() => {
                takeOffCover(
                  `playlist:${playlist.id}`,
                  <PlaylistArt playlist={playlist} className="w-full" />,
                );
                open({ kind: 'playlist', id: playlist.id });
              }}
              menu={musicMenuFor(
                { kind: 'playlist', id: playlist.id },
                playlist.name,
                player,
                open,
                addingTo,
              )}
              isPlaying={
                state.isPlaying && isPlayingFrom({ kind: 'playlist', id: playlist.id }, state)
              }
              onPlay={() => {
                if (isPlayingFrom({ kind: 'playlist', id: playlist.id }, state)) {
                  player.toggle();

                  return;
                }

                void fetchPlaylist(playlist.id).then((read) => {
                  const tracks = read.entries.flatMap((entry) =>
                    entry.item === null || entry.item.track === null ? [] : [entry.item.track],
                  );

                  player.play(tracks, 0, {
                    source: { kind: 'playlist', id: playlist.id, name: playlist.name },
                    isOrdered: playlist.isOrdered,
                  });
                });
              }}
            />
          ),
        })),
      ]}
    />
  );
};

PlaylistShelf.displayName = 'PlaylistShelf';

export { PlaylistShelf, describePlaylist };
