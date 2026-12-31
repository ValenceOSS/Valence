import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import type { AgeRatingProps } from "@ValenceLabs/core/components/AgeRating/AgeRating.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { ageRatingStyles } from "@ValenceLabs/core/components/AgeRating/ageRatingStyles";

const PICTURES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("./ratings/*.png", { eager: true, import: "default", query: "?url" }),
  ).map(([path, url]) => [path.replace(/^.*\/|\.png$/g, ""), url]),
);

const BOARD = {
  bbfc: "BBFC",
  us: "MPA",
  mpa: "MPA",
  tv: "TV Parental Guidelines",
  ifco: "IFCO",
  acb: "ACB",
  fsk: "FSK",
  kijkwijzer: "Kijkwijzer",
  icaa: "ICAA",
} as const;

/** A title's age rating as the board that issued it publishes it, from the board's own artwork, or the rating written in an outline badge where there is no artwork for it. */
const AgeRating = ({
  rating,
  system = "bbfc",
  size = "md",
  label: said,
  className,
}: AgeRatingProps) => {
  const board = system === "us" ? "mpa" : system;
  const picture =
    board === null
      ? undefined
      : PICTURES[
          `${board}-${rating
            .toLowerCase()
            .replace(/[\s_]+/g, "-")
            .replace(/^tv-/, "")}`
        ];
  const label =
    said ?? (system === null ? `Rated ${rating}` : `Rated ${rating} by the ${BOARD[system]}`);
  if (picture === undefined) {
    return (
      <span
        className={cn(ageRatingStyles(), className)}
        data-size={size}
        role="img"
        aria-label={label}
      >
        <Badge tone="outline" size={size === "sm" ? "sm" : "md"}>
          {rating}
        </Badge>
      </span>
    );
  }
  return (
    <img
      className={cn(ageRatingStyles({ picture: size }), className)}
      data-size={size}
      src={picture}
      alt={label}
      draggable={false}
    />
  );
};
AgeRating.displayName = "AgeRating";

export { AgeRating };
