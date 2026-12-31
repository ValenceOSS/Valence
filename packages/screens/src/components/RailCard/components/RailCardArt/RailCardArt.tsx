import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { RailCardPress } from "@ValenceScreens/components/RailCard/components/RailCardPress/RailCardPress";
import { t } from "@ValenceI18n/t";
import { useState } from "react";
import type { RailCardArtProps } from "@ValenceScreens/components/RailCard/components/RailCardArt/RailCardArt.types";

/**
 * A title resting as its picture alone, the way a home page lays one out: its backdrop lying flat
 * with its own logo drawn in, or its name where it has none, a flag for what is new about it, and a
 * thin bar beneath for how far through it somebody is.
 *
 * @param title - What it is called, which stands in for a missing logo.
 * @param imageUrl - Its backdrop.
 * @param logoUrl - Its logo.
 * @param flag - What is new about it.
 * @param watchedFraction - How far through it this viewer is.
 * @param href - Where it goes.
 * @param onSelect - Told it was pressed.
 * @param isLazy - Whether its pictures wait until it comes near the screen.
 */
const RailCardArt = ({
  title,
  imageUrl,
  logoUrl,
  flag,
  watchedFraction,
  href,
  onSelect,
  isLazy = false,
}: RailCardArtProps) => {
  const [isLogoMissing, setIsLogoMissing] = useState(false);
  const lazy = isLazy ? ({ loading: "lazy" } as const) : {};

  return (
    <RailCardPress
      onSelect={onSelect}
      label={flag === undefined ? title : `${title}, ${flag}`}
      {...(href === undefined ? {} : { href })}
      className="gap-2"
    >
      <span
        data-rest=""
        className="relative block aspect-video w-full overflow-hidden rounded-lg bg-raised [box-shadow:var(--rail-card-picture-shadow)]"
      >
        {imageUrl === undefined ? null : (
          <img
            src={imageUrl}
            alt=""
            {...lazy}
            decoding="async"
            draggable={false}
            className="absolute inset-0 size-full object-cover"
          />
        )}

        <span className="absolute inset-0 bg-linear-to-tr from-void/70 via-void/10 to-transparent" />

        {logoUrl !== undefined && !isLogoMissing ? (
          <img
            src={logoUrl}
            alt=""
            {...lazy}
            decoding="async"
            draggable={false}
            onError={() => {
              setIsLogoMissing(true);
            }}
            className="absolute bottom-[14%] start-[6%] max-h-[40%] max-w-[55%] object-contain object-left-bottom drop-shadow-lg"
          />
        ) : (
          <span className="absolute inset-x-[6%] bottom-[14%] line-clamp-2 text-start text-lg leading-tight font-bold tracking-tight text-mist drop-shadow-lg">
            {title}
          </span>
        )}

        {flag === undefined ? null : (
          <span className="absolute start-0 top-0 rounded-ee-lg bg-mist px-3 py-1 text-xs font-bold whitespace-nowrap text-void">
            {flag}
          </span>
        )}
      </span>

      {watchedFraction === undefined || watchedFraction <= 0 ? null : (
        <Progress
          label={t("common.watched")}
          value={Math.round(Math.min(watchedFraction, 1) * 100)}
          thin
          full
          className="px-[20%]"
        />
      )}
    </RailCardPress>
  );
};

RailCardArt.displayName = "RailCardArt";

export { RailCardArt };
