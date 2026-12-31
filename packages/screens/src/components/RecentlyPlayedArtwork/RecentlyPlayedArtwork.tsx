import { Heart as HeartFilledIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MixArtwork } from "@ValenceScreens/components/MixArtwork/MixArtwork";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { PlaylistArt } from "@ValenceScreens/components/PlaylistArt/PlaylistArt";
import { recentlyPlayedEntryOf } from "@ValenceScreens/music/recentlyPlayedEntryOf";
import type { RecentlyPlayedArtworkProps } from "@ValenceScreens/components/RecentlyPlayedArtwork/RecentlyPlayedArtwork.types";

/**
 * The picture of a place music was played from lately: an album's cover, an artist's photo in a
 * circle, a playlist's own picture, a mix's — drawn as the mix itself on a tile, and by its first
 * cover where it is small — and a heart for liked songs.
 *
 * @param item - The place.
 * @param isTile - Whether it fills a tile of a shelf rather than standing small in a list.
 * @param className - Its size and shape where it stands small.
 */
const RecentlyPlayedArtwork = ({ item, isTile = false, className }: RecentlyPlayedArtworkProps) => {
  const entry = recentlyPlayedEntryOf(item);

  if (item.kind === "playlist") {
    return (
      <PlaylistArt playlist={item.playlist} {...(className === undefined ? {} : { className })} />
    );
  }

  if (item.kind === "mix" && isTile) {
    return <MixArtwork mix={item.mix} />;
  }

  if (entry.isLiked) {
    return (
      <span
        role="img"
        aria-label={entry.name}
        className={cn(
          "flex items-center justify-center bg-raised text-muted",
          isTile ? "aspect-square w-full rounded-tile" : "",
          className,
        )}
      >
        <Icon of={HeartFilledIcon} size={isTile ? 48 : 18} />
      </span>
    );
  }

  return (
    <MusicArtwork
      src={entry.artworkUrl}
      label={entry.name}
      shape={entry.shape}
      {...(className === undefined ? {} : { className })}
    />
  );
};

RecentlyPlayedArtwork.displayName = "RecentlyPlayedArtwork";

export { RecentlyPlayedArtwork };
