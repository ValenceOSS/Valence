import {
  MoreHorizontal as MoreHorizontalIcon,
  Radio as RadioIcon,
  Unlink as UnlinkIcon,
} from '@keyline-icons/react';
import { startRadio } from '@ValenceClient/music/startRadio';
import {
  Bin as BinFilledIcon,
  ChevronDown as ChevronDownFilledIcon,
  ChevronUp as ChevronUpFilledIcon,
  ListMusic as QueueFilledIcon,
  Record as RecordFilledIcon,
  SkipForward as SkipForwardFilledIcon,
  User as UserFilledIcon,
  Video as VideoFilledIcon,
} from '@keyline-icons/react/fill';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { Icon } from '@ValenceUI/Icon';
import { notify } from '@ValenceUI/notify';
import { setMusicVideo } from '@ValenceScreens/music/musicVideo';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { useMyPlaylists } from '@ValenceClient/music/useMyPlaylists';
import { playlistGroupFor } from '@ValenceScreens/music/playlistGroupFor';
import type { TrackMenuProps } from './TrackMenu.types';
import { say } from '@ValenceI18n/say';

/**
 * Everything that can be done with one song besides playing it: queue it, put it in a playlist, go
 * to its album or artist, or take it out of the playlist it is in.
 *
 * A playlist is added to in one press from here. Making a new one names it after the song, which
 * is the one thing known about what it is for, and it can be renamed on its own page.
 *
 * @param track - The song.
 * @param onRemove - Takes it out of the playlist being shown, where it is in one of yours.
 * @param onUnlink - Unlinks the playlist's entry from this track, where it was linked wrongly.
 * @param onMoveUp - Moves it one place earlier in the playlist being shown, where it can go.
 * @param onMoveDown - Moves it one place later, where it can go.
 * @param className - Anything the caller's layout needs.
 */
const TrackMenu = ({
  track,
  onRemove,
  onUnlink,
  onMoveUp,
  onMoveDown,
  className,
}: TrackMenuProps) => {
  const { player } = useMusicPlayer();
  const { open } = useMusicNavigation();
  const playlists = useMyPlaylists();
  const [artist] = track.artists;

  return (
    <ActionMenu
      label={say('common.moreForTitle', { title: track.title })}
      align="end"
      size="sm"
      {...(className === undefined ? {} : { className })}
      trigger={<Icon of={MoreHorizontalIcon} size={18} />}
      groups={[
        {
          items: [
            {
              id: 'radio',
              label: say('screens.musicMenuFor.goToRadio'),
              icon: <Icon of={RadioIcon} size={16} />,
              onChoose: () => {
                void startRadio(player, [track], `song:${track.id}`, track.title);
              },
            },
            {
              id: 'next',
              label: say('common.playNext'),
              icon: <Icon of={SkipForwardFilledIcon} size={16} />,
              onChoose: () => {
                player.playNext([track]);
                notify.say(say('screens.trackMenu.titlePlaysNext', { title: track.title }));
              },
            },
            {
              id: 'queue',
              label: say('common.addToQueue'),
              icon: <Icon of={QueueFilledIcon} size={16} />,
              onChoose: () => {
                player.addToQueue([track]);
                notify.say(say('screens.trackMenu.addedTitleToTheQueue', { title: track.title }));
              },
            },
          ],
        },
        playlistGroupFor(track.title, () => Promise.resolve([track.id]), playlists, open),
        {
          items: [
            ...(track.videoKey === null
              ? []
              : [
                  {
                    id: 'video',
                    label: say('common.watchTheVideo'),
                    icon: <Icon of={VideoFilledIcon} size={16} />,
                    onChoose: () => {
                      if (track.videoKey !== null) {
                        player.pause();
                        setMusicVideo({ title: track.title, videoKey: track.videoKey });
                      }
                    },
                  },
                ]),
            {
              id: 'album',
              label: say('common.goToAlbum'),
              icon: <Icon of={RecordFilledIcon} size={16} />,
              onChoose: () => {
                open({ kind: 'album', id: track.album.id });
              },
            },
            ...(artist === undefined
              ? []
              : [
                  {
                    id: 'artist',
                    label: say('common.goToArtist'),
                    icon: <Icon of={UserFilledIcon} size={16} />,
                    onChoose: () => {
                      open({ kind: 'artist', id: artist.id });
                    },
                  },
                ]),
            ...(onMoveUp === undefined
              ? []
              : [
                  {
                    id: 'up',
                    label: say('common.moveUp'),
                    icon: <Icon of={ChevronUpFilledIcon} size={16} />,
                    onChoose: onMoveUp,
                  },
                ]),
            ...(onMoveDown === undefined
              ? []
              : [
                  {
                    id: 'down',
                    label: say('common.moveDown'),
                    icon: <Icon of={ChevronDownFilledIcon} size={16} />,
                    onChoose: onMoveDown,
                  },
                ]),
            ...(onUnlink === undefined
              ? []
              : [
                  {
                    id: 'unlink',
                    label: say('common.unlinkFromThisTrack'),
                    icon: <Icon of={UnlinkIcon} size={16} />,
                    onChoose: onUnlink,
                  },
                ]),
            ...(onRemove === undefined
              ? []
              : [
                  {
                    id: 'remove',
                    label: say('common.removeFromThisPlaylist'),
                    icon: <Icon of={BinFilledIcon} size={16} />,
                    isDestructive: true,
                    onChoose: onRemove,
                  },
                ]),
          ],
        },
      ]}
    />
  );
};

TrackMenu.displayName = 'TrackMenu';

export { TrackMenu };
