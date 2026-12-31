import { useState } from "react";
import { Button } from "@ValenceUI/Button";
import { Link } from "@ValenceUI/Link";
import { cn } from "@ValenceUI/cn";
import { WatchedBar } from "@ValenceUI/WatchedBar";
import type { ArtCardProps } from "@ValenceUI/ArtCard.types";

/**
 * A title as a picture alone, the way a streaming service's home page lays one out: its backdrop,
 * lying flat, with its own logo drawn into the corner rather than its name written beneath. Where
 * there is no logo the name is written into the picture in its place, so the card still says what
 * it is.
 *
 * A flag in the top left corner says what is new about it — just added, or a new episode — on a
 * see-through dark tab that takes on the colour of the picture beneath, and a thin bar beneath the
 * picture says how far through it this viewer is.
 *
 * @param title - What it is called, which a reader hears and which stands in for a missing logo.
 * @param imageUrl - Its backdrop.
 * @param logoUrl - Its logo, drawn over the backdrop.
 * @param flag - What is new about it, where anything is.
 * @param watchedFraction - How far through it this viewer is.
 * @param onSelect - Told it was pressed.
 * @param href - Where it goes, which makes it a link that can be opened in a new tab; a plain click
 *   still goes through onSelect.
 * @param isStill - Whether to hold the picture still rather than letting it zoom under a pointer.
 * @param isLazy - Whether its pictures wait until the card comes near the screen, as a card far
 *   along a row does, rather than being asked for at once.
 * @param className - Extra classes for the caller's own layout.
 */
const ArtCard = ({
  title,
  imageUrl,
  logoUrl,
  flag,
  watchedFraction,
  onSelect,
  href,
  isStill = false,
  isLazy = false,
  className,
}: ArtCardProps) => {
  const [isLogoMissing, setIsLogoMissing] = useState(false);
  const hasLogo = logoUrl !== undefined && !isLogoMissing;
  const watched = watchedFraction === undefined ? null : Math.min(Math.max(watchedFraction, 0), 1);
  const named = flag === undefined ? title : `${title}, ${flag}`;
  const face = (
    <span className="relative block aspect-video w-full overflow-hidden rounded-lg bg-surface-raised shadow-[var(--shadow-lifted)]">
      {imageUrl === undefined ? null : (
        <img
          src={imageUrl}
          alt=""
          {...(isLazy ? { loading: "lazy" } : {})}
          decoding="async"
          draggable={false}
          className={`absolute inset-0 size-full object-cover ${
            isStill
              ? ""
              : "transition-transform duration-[var(--duration-base)] ease-[var(--ease-out)] motion-reduce:transition-none hover-hover:group-hover:scale-[1.03]"
          }`}
        />
      )}

      <span className="absolute inset-0 bg-linear-to-tr from-shade/70 via-shade/10 to-transparent" />

      {hasLogo ? (
        <img
          src={logoUrl}
          alt=""
          {...(isLazy ? { loading: "lazy" } : {})}
          decoding="async"
          draggable={false}
          className="absolute bottom-[14%] start-[6%] max-h-[40%] max-w-[55%] object-contain object-left-bottom drop-shadow-lg"
          onError={() => {
            setIsLogoMissing(true);
          }}
        />
      ) : (
        <span className="absolute inset-x-[6%] bottom-[14%] line-clamp-2 text-start text-lg font-bold leading-tight tracking-tight text-on-scrim drop-shadow-lg">
          {title}
        </span>
      )}

      {flag === undefined ? null : (
        <span className="absolute top-0 start-0 bg-on-scrim text-shade whitespace-nowrap rounded-ee-lg px-3 py-1 text-xs font-bold">
          {flag}
        </span>
      )}
    </span>
  );

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {href === undefined ? (
        <Button
          variant="bare"
          size="none"
          hasTooltip={false}
          label={named}
          className="group block w-full"
          onClick={onSelect}
        >
          {face}
        </Button>
      ) : (
        <Link
          href={href}
          look="bare"
          label={named}
          onNavigate={onSelect}
          className="group block w-full rounded-lg"
        >
          {face}
        </Link>
      )}

      {watched === null || watched <= 0 ? null : <WatchedBar watched={watched} />}
    </div>
  );
};

ArtCard.displayName = "ArtCard";

export { ArtCard };
