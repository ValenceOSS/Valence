import { useState } from "react";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MonogramArt } from "@ValenceLabs/core/components/MonogramArt/MonogramArt";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import type { PlaylistCoverProps } from "@ValenceScreens/components/PlaylistCover/PlaylistCover.types";

const BASE_TEXT_PX = 16;
/**
 * A playlist's cover: the one its owner gave it, or else one made of the covers of what is in it —
 * the first album's alone where there is only one, four in a grid once there are four, and its
 * initials on Valence's dotted ground where there is nothing yet or a cover will not load.
 *
 * @param name - The playlist, for anybody not looking at it.
 * @param albumIds - The albums whose covers to use, in the order they come up.
 * @param artwork - The address of a cover of its own, which is used instead where there is one.
 * @param standIn - An icon drawn in place of the initials where there is no cover yet.
 * @param iconSize - How large that is.
 * @param className - Its size and anything else the caller's layout needs.
 */
const PlaylistCover = ({
  name,
  albumIds,
  artwork = null,
  standIn,
  iconSize = 22,
  className,
}: PlaylistCoverProps) => {
  const [failed, setFailed] = useState<readonly string[]>([]);
  const wanted =
    artwork !== null
      ? [artwork]
      : (albumIds.length >= 4 ? albumIds.slice(0, 4) : albumIds.slice(0, 1)).map((albumId) =>
          albumArtworkUrl(albumId),
        );
  const tiles = wanted.some((address) => failed.includes(address)) ? [] : wanted;

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "relative grid aspect-square shrink-0 overflow-hidden rounded-tile bg-wash text-muted",
        tiles.length === 4 ? "grid-cols-2" : "grid-cols-1",
        className,
      )}
    >
      {tiles.length === 0 ? (
        standIn === undefined ? (
          <MonogramArt title={name} />
        ) : (
          <span
            className="flex items-center justify-center"
            style={Object.fromEntries([
              ["--cover-icon", `${(iconSize / BASE_TEXT_PX).toString()}rem`],
            ])}
          >
            <Icon of={standIn} size={iconSize} className="size-[var(--cover-icon)]" />
          </span>
        )
      ) : (
        tiles.map((address) => (
          <img
            key={address}
            src={address}
            alt=""
            loading="lazy"
            draggable={false}
            className="size-full object-cover"
            onError={() => {
              setFailed((gone) => [...gone, address]);
            }}
          />
        ))
      )}
    </span>
  );
};

PlaylistCover.displayName = "PlaylistCover";

export { PlaylistCover };
