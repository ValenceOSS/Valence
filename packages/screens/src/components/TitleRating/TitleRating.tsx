import { AgeRating } from "@ValenceLabs/core/components/AgeRating/AgeRating";
import type { AgeRatingSystem } from "@ValenceLabs/core/components/AgeRating/AgeRating.types";
import { ageRatingOf } from "@ValenceCore/functions/ageRatingOf";
import type { TitleRatingProps } from "@ValenceScreens/components/TitleRating/TitleRating.types";

const SYSTEMS: Readonly<Record<string, AgeRatingSystem>> = {
  bbfc: "bbfc",
  mpa: "mpa",
  tv: "tv",
  ifco: "ifco",
  acb: "acb",
  fsk: "fsk",
  kijkwijzer: "kijkwijzer",
  icaa: "icaa",
};

/**
 * A title's certificate as the board that issued it publishes it, or written out where that board
 * has no mark for it.
 *
 * @param certification - The certificate, as the catalogue gives it.
 * @param region - The country whose board issued it.
 * @param size - How tall it stands.
 * @param className - Extra classes for the caller's own layout.
 */
const TitleRating = ({ certification, region, size = "sm", className }: TitleRatingProps) => {
  const rating = ageRatingOf(region, certification);
  const [board = "", ...mark] = rating.picture?.split("-") ?? [];
  const system = SYSTEMS[board] ?? null;

  return (
    <AgeRating
      rating={system === null ? rating.said : mark.join("-")}
      system={system}
      label={rating.label}
      size={size}
      {...(className === undefined ? {} : { className })}
    />
  );
};

TitleRating.displayName = "TitleRating";

export { TitleRating };
