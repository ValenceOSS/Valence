import { Plus as PlusIcon } from '@keyline-icons/react';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { notify } from '@ValenceUI/notify';
import { useMyPlaylists } from '@ValenceClient/music/useMyPlaylists';
import { MusicArtwork } from '@ValenceScreens/components/MusicArtwork/MusicArtwork';
import { PLAYER_TOASTS } from '@ValenceScreens/components/VideoPlayer/PLAYER_TOASTS';
import { playlistGroupFor } from '@ValenceScreens/music/playlistGroupFor';
import type { OnScreenSongProps } from './OnScreenSong.types';
import { say } from '@ValenceI18n/say';

/**
 * The song playing in the scene, with who it is by. One in the music library opens its album and
 * can be put in a playlist without leaving the film; one that is not is only named.
 *
 * @param song - The song.
 * @param onOpenAlbum - Told which album to open.
 * @param hasMenu - Whether it can be put in a playlist from here.
 */
const OnScreenSong = ({ song, onOpenAlbum, hasMenu = false }: OnScreenSongProps) => {
  const playlists = useMyPlaylists();
  const { track } = song;
  const face = (
    <>
      <MusicArtwork src={song.coverUrl} label="" shape="row" className="h-10 w-10 shrink-0" />

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-text">{song.title}</span>
        <span className="truncate text-xs text-text-muted">{song.artist}</span>
      </span>
    </>
  );

  if (track === null) {
    return <div className="flex min-w-0 items-center gap-3 p-1.5">{face}</div>;
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <Button
        variant="bare"
        size="none"
        hasTooltip={false}
        data-highlight="song"
        onClick={() => {
          onOpenAlbum(track.album.id);
        }}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 text-start outline-none focus-visible:focus-ring"
      >
        {face}
      </Button>

      {hasMenu ? (
        <ActionMenu
          label={say('common.addToPlaylist')}
          align="end"
          size="sm"
          trigger={<Icon of={PlusIcon} size={18} />}
          groups={[
            playlistGroupFor(
              track.title,
              () => Promise.resolve([track.id]),
              playlists,
              () => {
                notify.worked(
                  say('screens.music.playlistGroupFor.addedToName', { name: track.title }),
                  { where: PLAYER_TOASTS },
                );
              },
              PLAYER_TOASTS,
            ),
          ]}
        />
      ) : null}
    </div>
  );
};

OnScreenSong.displayName = 'OnScreenSong';

export { OnScreenSong };
