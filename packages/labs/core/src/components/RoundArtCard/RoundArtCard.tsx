import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { RoundArtCardProps } from "@ValenceLabs/core/components/RoundArtCard/RoundArtCard.types";

/**
 * A title as a large round picture with its own logo across the lower part, the way a children's
 * home leads with the shows a child already knows: recognised by their look before their name can
 * be read. Where there is no logo the name is written in its place.
 *
 * @param title - What it is called, which a reader hears and which stands in for a missing logo.
 * @param imageUrl - Its backdrop, cut to a circle.
 * @param logoUrl - Its logo, drawn over the backdrop.
 * @param onSelect - Told it was pressed.
 * @param href - Where it goes, which makes it a link that can be opened in a new tab; a plain click
 *   still goes through onSelect.
 * @param isLazy - Whether its pictures wait until the card comes near the screen.
 * @param className - Extra classes for the caller's own layout.
 */
const RoundArtCard = ({
  title,
  imageUrl,
  logoUrl,
  onSelect,
  href,
  isLazy = false,
  className,
}: RoundArtCardProps) => {
  const [isLogoMissing, setIsLogoMissing] = useState(false);
  const hasLogo = logoUrl !== undefined && !isLogoMissing;
  const face = (
    <span className="relative block aspect-square w-full overflow-hidden rounded-full [corner-shape:round] bg-raised shadow-(--shadow-raise) ring-0 ring-mist/80 transition-[box-shadow] duration-200 ease-(--ease-out) group-focus-visible:ring-4 pointer-fine:group-hover:ring-4">
      {imageUrl === undefined ? null : (
        <img
          src={imageUrl}
          alt=""
          {...(isLazy ? { loading: "lazy" } : {})}
          decoding="async"
          draggable={false}
          className="absolute inset-0 size-full object-cover transition-transform duration-200 ease-(--ease-out) motion-reduce:transition-none pointer-fine:group-hover:scale-[1.05]"
        />
      )}

      <span className="absolute inset-0 bg-linear-to-t from-void/75 via-void/10 to-transparent" />

      {hasLogo ? (
        <img
          src={logoUrl}
          alt=""
          {...(isLazy ? { loading: "lazy" } : {})}
          decoding="async"
          draggable={false}
          className="absolute inset-x-[18%] bottom-[14%] mx-auto max-h-[28%] max-w-[64%] object-contain object-bottom drop-shadow-lg"
          onError={() => {
            setIsLogoMissing(true);
          }}
        />
      ) : (
        <span className="absolute inset-x-[16%] bottom-[16%] line-clamp-2 text-center text-lg font-bold leading-tight tracking-tight text-(--photo-ink) drop-shadow-lg">
          {title}
        </span>
      )}
    </span>
  );

  return (
    <div className={cn("flex flex-col p-1", className)}>
      {href === undefined ? (
        <Button
          variant="plain"
          tooltip={false}
          label={title}
          className="group block w-full"
          onClick={onSelect}
        >
          {face}
        </Button>
      ) : (
        <Link
          href={href}
          look="bare"
          label={title}
          onNavigate={onSelect}
          className="group block w-full rounded-full [corner-shape:round]"
        >
          {face}
        </Link>
      )}
    </div>
  );
};

RoundArtCard.displayName = "RoundArtCard";

export { RoundArtCard };
