import {
  MoreHorizontal as MoreHorizontalIcon,
  Radio as RadioIcon,
  Unlink as UnlinkIcon,
} from "@keyline-icons/react";
import { startRadio } from "@ValenceClient/music/startRadio";
import {
  Bin as BinFilledIcon,
  ChevronDown as ChevronDownFilledIcon,
  ChevronUp as ChevronUpFilledIcon,
  ListMusic as QueueFilledIcon,
  Record as RecordFilledIcon,
  SkipForward as SkipForwardFilledIcon,
  User as UserFilledIcon,
  Video as VideoFilledIcon,
} from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { say as toast } from "@ValenceLabs/core/components/Toast/say";
import { setMusicVideo } from "@ValenceScreens/music/musicVideo";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import { useMyPlaylists } from "@ValenceClient/music/useMyPlaylists";
import { playlistGroupFor } from "@ValenceScreens/music/playlistGroupFor";
import type { TrackMenuProps } from "@ValenceScreens/components/TrackMenu/TrackMenu.types";
import { t } from "@ValenceI18n/t";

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
    <GroupedMenu
      label={t("common.moreForTitle", { title: track.title })}
      icon={MoreHorizontalIcon}
      shape="pill"
      className={className}
      groups={[
        {
          items: [
            {
              id: "radio",
              label: t("screens.musicMenuFor.goToRadio"),
              icon: RadioIcon,
              onChoose: () => {
                void startRadio(player, [track], `song:${track.id}`, track.title);
              },
            },
            {
              id: "next",
              label: t("common.playNext"),
              icon: SkipForwardFilledIcon,
              onChoose: () => {
                player.playNext([track]);
                toast(t("screens.trackMenu.titlePlaysNext", { title: track.title }));
              },
            },
            {
              id: "queue",
              label: t("common.addToQueue"),
              icon: QueueFilledIcon,
              onChoose: () => {
                player.addToQueue([track]);
                toast(t("screens.trackMenu.addedTitleToTheQueue", { title: track.title }));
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
                    id: "video",
                    label: t("common.watchTheVideo"),
                    icon: VideoFilledIcon,
                    onChoose: () => {
                      if (track.videoKey !== null) {
                        player.pause();
                        setMusicVideo({ title: track.title, videoKey: track.videoKey });
                      }
                    },
                  },
                ]),
            {
              id: "album",
              label: t("common.goToAlbum"),
              icon: RecordFilledIcon,
              onChoose: () => {
                open({ kind: "album", id: track.album.id });
              },
            },
            ...(artist === undefined
              ? []
              : [
                  {
                    id: "artist",
                    label: t("common.goToArtist"),
                    icon: UserFilledIcon,
                    onChoose: () => {
                      open({ kind: "artist", id: artist.id });
                    },
                  },
                ]),
            ...(onMoveUp === undefined
              ? []
              : [
                  {
                    id: "up",
                    label: t("common.moveUp"),
                    icon: ChevronUpFilledIcon,
                    onChoose: onMoveUp,
                  },
                ]),
            ...(onMoveDown === undefined
              ? []
              : [
                  {
                    id: "down",
                    label: t("common.moveDown"),
                    icon: ChevronDownFilledIcon,
                    onChoose: onMoveDown,
                  },
                ]),
            ...(onUnlink === undefined
              ? []
              : [
                  {
                    id: "unlink",
                    label: t("common.unlinkFromThisTrack"),
                    icon: UnlinkIcon,
                    onChoose: onUnlink,
                  },
                ]),
            ...(onRemove === undefined
              ? []
              : [
                  {
                    id: "remove",
                    label: t("common.removeFromThisPlaylist"),
                    icon: BinFilledIcon,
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

TrackMenu.displayName = "TrackMenu";

export { TrackMenu };
