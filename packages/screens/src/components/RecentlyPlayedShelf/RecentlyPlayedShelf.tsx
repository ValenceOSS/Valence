import { tracksFor } from "@ValenceClient/music/tracksFor";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { useMyPlaylists } from "@ValenceClient/music/useMyPlaylists";
import { MusicShelf } from "@ValenceScreens/components/MusicShelf/MusicShelf";
import { MusicTile } from "@ValenceScreens/components/MusicTile/MusicTile";
import { RecentlyPlayedArtwork } from "@ValenceScreens/components/RecentlyPlayedArtwork/RecentlyPlayedArtwork";
import { isPlayingFrom } from "@ValenceScreens/music/isPlayingFrom";
import { musicMenuFor } from "@ValenceScreens/music/musicMenuFor";
import { recentlyPlayedEntryOf } from "@ValenceScreens/music/recentlyPlayedEntryOf";
import { sourceOfMix } from "@ValenceScreens/music/sourceOfMix";
import { useMusicNavigation } from "@ValenceScreens/music/useMusicNavigation";
import type { RecentlyPlayedShelfProps } from "@ValenceScreens/components/RecentlyPlayedShelf/RecentlyPlayedShelf.types";

/**
 * The places music was played from lately — albums, artists, playlists, mixes and liked songs — as
 * a rail of tiles, the latest first, each opening the place and playing it from its corner.
 *
 * @param heading - What the shelf is called.
 * @param items - The places, the latest first.
 */
const RecentlyPlayedShelf = ({ heading, items }: RecentlyPlayedShelfProps) => {
  const { open } = useMusicNavigation();
  const { state, player } = useMusicPlayer();
  const addingTo = useMyPlaylists();

  if (items.length === 0) {
    return null;
  }

  return (
    <MusicShelf
      heading={heading}
      tiles={items.map((item) => {
        const entry = recentlyPlayedEntryOf(item);

        return {
          key: entry.key,
          tile: (
            <MusicTile
              title={entry.name}
              detail={entry.detail}
              shape={entry.shape}
              artwork={<RecentlyPlayedArtwork item={item} isTile />}
              onOpen={() => {
                open(entry.view);
              }}
              menu={musicMenuFor(entry.view, entry.name, player, open, addingTo)}
              isPlaying={state.isPlaying && isPlayingFrom(entry.view, state)}
              onPlay={() => {
                if (isPlayingFrom(entry.view, state)) {
                  player.toggle();

                  return;
                }

                void tracksFor(entry.view, entry.name).then((found) => {
                  if (found !== null && found.tracks.length > 0) {
                    player.play(found.tracks, 0, {
                      source: item.kind === "mix" ? sourceOfMix(item.mix) : found.source,
                      isOrdered: found.isOrdered,
                    });
                  }
                });
              }}
            />
          ),
        };
      })}
    />
  );
};

RecentlyPlayedShelf.displayName = "RecentlyPlayedShelf";

export { RecentlyPlayedShelf };
