import { useState } from "react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { cn } from "@ValenceLabs/core/functions/cn";
import { MEDIA_TILE_SHAPES } from "@ValenceLabs/core/components/MediaTile/MEDIA_TILE_SHAPES";
import type { MediaTileProps } from "@ValenceLabs/core/components/MediaTile/MediaTile.types";

/**
 * One title as a tile: its picture, upright as a poster, flat as a still or square, with its name
 * and a line beneath. Short facts sit over the top of the picture, a mark of the caller's own in its
 * corner, who it is for over its top and where it stands along its foot; a wide one carries its
 * logo, and a meter runs along the bottom where there is one. The whole tile is pressed, or followed
 * where it has an address, and where the picture will not load its first letter stands in.
 *
 * @param title - What it is called.
 * @param subtitle - A line beneath, such as the year.
 * @param picture - Its artwork.
 * @param logo - Its logo, drawn over a wide picture.
 * @param shape - Which way up the picture is.
 * @param badges - Short facts over the top of the picture.
 * @param corner - A mark in the top corner, such as that it has been watched.
 * @param overlay - Something laid over the top of the picture, such as who asked for it.
 * @param foot - Something along the picture's foot, such as where it comes from and stands.
 * @param meter - How far along it is, as a bar across the bottom of the picture.
 * @param label - What it is read out as, where its title, line and facts do not say enough.
 * @param onPress - Told it was pressed; with neither this nor an address, the tile stands still.
 * @param href - Where it goes, making it a link that can be opened elsewhere.
 * @param className - Extra classes for the caller's layout.
 */
const MediaTile = ({
  title,
  subtitle,
  picture,
  logo,
  shape = "poster",
  badges = [],
  corner,
  overlay,
  foot,
  meter,
  label,
  onPress,
  href,
  className,
}: MediaTileProps) => {
  const [missing, setMissing] = useState<string | null>(null);
  const [isLogoMissing, setIsLogoMissing] = useState(false);
  const shows = picture !== null && picture !== undefined && picture !== missing;
  const said =
    label ??
    [title, typeof subtitle === "string" ? subtitle : "", ...badges.map((badge) => badge.label)]
      .filter((part) => part !== "")
      .join(", ");

  return (
    <div
      className={cn(
        "group/tile relative flex w-full flex-col gap-2.5 text-start text-text",
        className,
      )}
    >
      {href === undefined && onPress === undefined ? null : href === undefined ? (
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          aria-label={said}
          onClick={onPress}
          className="absolute inset-0 z-10 rounded-[calc(24px*var(--round))]"
        />
      ) : (
        <Link
          href={href}
          look="bare"
          onNavigate={onPress}
          className="absolute inset-0 z-10 rounded-[calc(24px*var(--round))]"
        >
          <span className="sr-only">{said}</span>
        </Link>
      )}
      <span
        className={cn(
          "relative block overflow-hidden rounded-[calc(24px*var(--round))] bg-wash ring-1 ring-border",
          MEDIA_TILE_SHAPES[shape],
        )}
      >
        {shows ? (
          <img
            src={picture}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => {
              setMissing(picture);
            }}
            className="h-full w-full object-cover [transition:scale_0.3s_var(--ease-out)] group-hover/tile:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center text-4xl font-semibold text-muted"
          >
            {title.trim().slice(0, 1).toUpperCase()}
          </span>
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-void/60 via-void/5 to-transparent"
        />
        {badges.length === 0 ? null : (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute start-2 top-2 flex flex-wrap gap-1"
          >
            {badges.map((badge) => (
              <Badge
                key={badge.label}
                size="xs"
                tone={badge.tone}
                icon={badge.icon ?? null}

                soft
              >
                {badge.label}
              </Badge>
            ))}
          </span>
        )}
        {overlay === undefined || overlay === null ? null : (
          <span className="pointer-events-none absolute start-2 top-2 flex max-w-[calc(100%-1rem)]">
            {overlay}
          </span>
        )}
        {corner === undefined || corner === null ? null : (
          <span className="absolute end-2 top-2 z-20 flex">{corner}</span>
        )}
        {shape !== "wide" || logo === null || logo === undefined || isLogoMissing ? null : (
          <img
            src={logo}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => {
              setIsLogoMissing(true);
            }}
            className="pointer-events-none absolute bottom-[16%] start-[6%] max-h-[38%] max-w-[55%] object-contain object-left-bottom drop-shadow-lg"
          />
        )}
        {foot === undefined || foot === null ? null : (
          <span className="absolute bottom-2 start-2 z-20 flex items-center gap-1.5">{foot}</span>
        )}
        {meter === undefined ? null : (
          <span className="absolute inset-x-0 bottom-0 z-20">
            <Progress label={meter.label} value={meter.value} tone={meter.tone} thin full />
          </span>
        )}
      </span>
      <span aria-hidden="true" className="flex min-w-0 flex-col gap-0.5 px-0.5">
        <span className="truncate text-sm font-medium">{title}</span>
        {subtitle === undefined || subtitle === "" ? null : (
          <span className="truncate text-xs text-muted">{subtitle}</span>
        )}
      </span>
    </div>
  );
};
MediaTile.displayName = "MediaTile";

export { MediaTile };
