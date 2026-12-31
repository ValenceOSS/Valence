import { startRadio } from "@ValenceClient/music/startRadio";
import { writeMusicView } from "@ValenceClient/music/musicView";
import {
  Eye as EyeIcon,
  ListPlus as ListPlusIcon,
  Radio as RadioIcon,
  Shuffle as ShuffleIcon,
} from "@keyline-icons/react";
import {
  Play as PlayFilledIcon,
  SkipForward as SkipForwardFilledIcon,
} from "@keyline-icons/react/fill";
import { tracksFor } from "@ValenceClient/music/tracksFor";
import type { MenuGroup } from "@ValenceScreens/components/GroupedMenu/GroupedMenu.types";
import type { MusicPlayer } from "@ValenceClient/music/createMusicPlayer";
import type { MusicView } from "@ValenceClient/music/musicView";
import { playlistGroupFor } from "@ValenceScreens/music/playlistGroupFor";
import type { MyPlaylists } from "@ValenceClient/music/useMyPlaylists.types";
import { t } from "@ValenceI18n/t";

/**
 * What can be done to an album, an artist, a playlist or somebody's liked songs from wherever it is
 * shown — play it, shuffle it, put it next or at the end of the queue, add all of it to a playlist,
 * or open it — for the menu that opens over it.
 *
 * Its songs are only fetched once something is chosen, so a list of a hundred albums does not
 * fetch a hundred albums' songs to be ready for a right-click that may never come.
 *
 * @param view - The page it opens.
 * @param name - What it is called.
 * @param player - The player to hand its songs to.
 * @param open - Opens a page of the music section.
 * @param playlists - This profile's playlists, to offer adding all of it to one.
 * @returns The menu's items.
 */
const musicMenuFor = (
  view: MusicView,
  name: string,
  player: MusicPlayer,
  open: (view: MusicView) => void,
  playlists?: MyPlaylists,
): MenuGroup[] => {
  const withSongs = (then: (found: NonNullable<Awaited<ReturnType<typeof tracksFor>>>) => void) => {
    void tracksFor(view, name).then((found) => {
      if (found !== null && found.tracks.length > 0) {
        then(found);
      }
    });
  };

  return [
    {
      items: [
        {
          id: "play",
          label: t("common.play"),
          icon: PlayFilledIcon,
          onChoose: () => {
            withSongs(({ tracks, source, isOrdered }) => {
              player.play(tracks, 0, { source, isOrdered });
            });
          },
        },
        {
          id: "shuffle",
          label: t("common.shuffle"),
          icon: ShuffleIcon,
          onChoose: () => {
            withSongs(({ tracks, source }) => {
              player.play(tracks, Math.floor(Math.random() * tracks.length), {
                source,
                isShuffled: true,
              });
            });
          },
        },
        {
          id: "radio",
          label: t("screens.musicMenuFor.goToRadio"),
          icon: RadioIcon,
          onChoose: () => {
            withSongs(({ tracks }) => {
              void startRadio(player, tracks, writeMusicView(view) ?? "home", name);
            });
          },
        },
        {
          id: "next",
          label: t("common.playNext"),
          icon: SkipForwardFilledIcon,
          onChoose: () => {
            withSongs(({ tracks }) => {
              player.playNext(tracks);
            });
          },
        },
        {
          id: "queue",
          label: t("common.addToQueue"),
          icon: ListPlusIcon,
          onChoose: () => {
            withSongs(({ tracks }) => {
              player.addToQueue(tracks);
            });
          },
        },
      ],
    },
    ...(playlists === undefined
      ? []
      : [
          playlistGroupFor(
            name,
            async () => (await tracksFor(view, name))?.tracks.map((track) => track.id) ?? [],
            playlists,
            open,
          ),
        ]),
    {
      items: [
        {
          id: "open",
          label: t("common.openName", { name }),
          icon: EyeIcon,
          onChoose: () => {
            open(view);
          },
        },
      ],
    },
  ];
};

export { musicMenuFor };
