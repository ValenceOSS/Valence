import { ColourInput } from "@ValenceLabs/core/components/ColourInput/ColourInput";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { GradientTileProps } from "@ValenceLabs/core/components/GradientTile/GradientTile.types";

/**
 * Two colours chosen as one gradient: a tile painted from the first at its top to the second at
 * its bottom, with a swatch for each colour sat at its end that opens the colour's picker.
 *
 * @param from - The colour at the top.
 * @param to - The colour at the bottom.
 * @param onChange - Told both colours whenever either changes.
 * @param fromLabel - What the first colour is called.
 * @param toLabel - What the second colour is called.
 * @param className - Classes for the tile.
 */
const GradientTile = ({
  from,
  to,
  onChange,
  fromLabel = "Top colour",
  toLabel = "Bottom colour",
  className,
}: GradientTileProps) => (
  <div
    className={cn(
      "v-gradient-tile [corner-shape:round] flex aspect-square w-full flex-col items-center justify-between rounded-[calc(28px*var(--round))] p-3.5 [&_.v-colour-swatch]:[--h:1.5rem] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_8%,transparent)]",
      className,
    )}
    style={{ backgroundImage: `linear-gradient(to bottom, ${from}, ${to})` }}
  >
    <ColourInput
      look="swatch"
      aria-label={fromLabel}
      value={from}
      onValueChange={(next) => {
        onChange(next, to);
      }}
    />

    <ColourInput
      look="swatch"
      aria-label={toLabel}
      value={to}
      onValueChange={(next) => {
        onChange(from, next);
      }}
    />
  </div>
);

GradientTile.displayName = "GradientTile";

export { GradientTile };
