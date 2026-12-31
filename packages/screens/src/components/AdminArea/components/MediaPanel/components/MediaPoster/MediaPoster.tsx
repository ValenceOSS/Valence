import { useState } from "react";
import { ImageX as ImageXIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { MediaPosterProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaPoster/MediaPoster.types";
import { t } from "@ValenceI18n/t";

/**
 * A title's poster or cover at the size of a row in a list, read from the server's own copy. Where
 * there is none, or it will not load, the space it would take says so, since missing artwork is one
 * of the things an administrator looks down this list to find.
 *
 * @param src - Where the server serves the picture, or null where there is none.
 * @param isSquare - Whether it is a square cover, as an album's is, rather than a tall poster.
 * @param isWide - Whether it is a still from the video, as an episode's is, rather than a poster.
 * @param className - Extra classes for the caller's own layout.
 */
const MediaPoster = ({ src, isSquare = false, isWide = false, className }: MediaPosterProps) => {
  const [missing, setMissing] = useState<string | null>(null);

  return (
    <span
      className={cn(
        "relative flex w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-wash",
        isSquare ? "aspect-square" : isWide ? "aspect-video" : "aspect-[2/3]",
        className,
      )}
    >
      {src === null || missing === src ? (
        <Icon
          of={ImageXIcon}
          size={14}
          tone="muted"
          label={t("screens.mediaPanel.mediaPoster.noArtwork")}
        />
      ) : (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => {
            setMissing(src);
          }}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
};

MediaPoster.displayName = "MediaPoster";

export { MediaPoster };
