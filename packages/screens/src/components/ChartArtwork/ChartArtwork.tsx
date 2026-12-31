import { cn } from "@ValenceLabs/core/functions/cn";
import { Logo } from "@ValenceLabs/core/components/Logo/Logo";
import { chartCoverUrl } from "@ValenceClient/music/chartCoverUrl";
import { cityCoverUrl } from "@ValenceClient/music/cityCoverUrl";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";
import { t } from "@ValenceI18n/t";
import { regionName } from "@ValenceScreens/live/regionName";
import type { ChartArtworkProps } from "@ValenceScreens/components/ChartArtwork/ChartArtwork.types";

/**
 * The picture Valence makes for a chart, laid out as every card is: the Valence mark top left, how
 * long the chart is, small and upper-case, top right, and the place's name large at the foot. A
 * country's is drawn on its flag in a grid of lit tiles filling the card, in light letters over a
 * soft shade top and bottom. A city's is a solid card with the corners on it and a photograph of the
 * city below them, edge to edge, its name at the photograph's foot.
 *
 * @param size - How many songs the chart holds.
 * @param place - The place it is the chart of, as the catalogue names it.
 * @param country - The place's two-letter country code, or nothing for the world's chart.
 * @param isCity - Whether the place is a city, drawn on a photograph of it under its own name.
 */
const ChartArtwork = ({ size, place, country, isCity = false }: ChartArtworkProps) => {
  const named = country === null || isCity ? place : regionName(country);
  const label = t("screens.chartArtwork.topSizePlace", { size: size.toString(), place: named });
  const shadow = isCity ? "" : "drop-shadow-[var(--shadow-legible)]";

  return (
    <span
      role="img"
      aria-label={label}
      className="@container relative block aspect-square w-full overflow-hidden rounded-xl bg-[color-mix(in_oklab,var(--color-text)_11%,var(--color-surface))]"
    >
      <span className={cn("absolute inset-x-0 bottom-0", isCity ? "top-[18.5cqi]" : "top-0")}>
        <MusicArtwork
          src={isCity ? cityCoverUrl(place) : chartCoverUrl(country)}
          label=""
          className="size-full"
        />
      </span>
      <span
        aria-hidden
        className={cn(
          "absolute inset-0",
          isCity
            ? "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-shade)_55%,transparent),transparent_40%)]"
            : "bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-shade)_55%,transparent),transparent_45%),linear-gradient(to_bottom,color-mix(in_oklab,var(--color-shade)_35%,transparent),transparent_30%)]",
        )}
      />
      <span
        className={cn(
          "absolute start-[6cqi] top-[6cqi] flex h-[6.5cqi]",
          isCity ? "text-text" : "text-on-scrim",
          shadow,
        )}
      >
        <Logo isCurrentColour className="h-full" />
      </span>
      <span
        className={cn(
          "absolute end-[6cqi] top-[6.25cqi] text-[6cqi] font-bold uppercase leading-none tracking-[0.04em]",
          isCity ? "text-text" : "text-on-scrim",
          shadow,
        )}
      >
        {t("screens.chartArtwork.topSize", { size: size.toString() })}
      </span>
      <span className="absolute inset-x-[6cqi] bottom-[4.5cqi] line-clamp-2 pb-[0.12em] text-[13cqi] font-extrabold leading-[1.08] tracking-[-0.03em] text-on-scrim drop-shadow-[var(--shadow-legible)]">
        {named}
      </span>
    </span>
  );
};

ChartArtwork.displayName = "ChartArtwork";

export { ChartArtwork };
