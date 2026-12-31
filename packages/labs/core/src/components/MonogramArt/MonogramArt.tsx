import { Logo } from "@ValenceLabs/core/components/Logo/Logo";
import { monogramOf } from "@ValenceLabs/core/components/MonogramArt/monogramOf";
import type { MonogramArtProps } from "@ValenceLabs/core/components/MonogramArt/MonogramArt.types";

/**
 * What stands in for a picture nothing was found for: a field of dots fading from one corner, the
 * Valence mark in the other, and the title's initials large at its foot. It fills whatever holds
 * it, and scales with it.
 *
 * @param title - What the initials are taken from.
 */
const MonogramArt = ({ title }: MonogramArtProps) => (
  <span aria-hidden className="@container absolute inset-0">
    <span className="absolute inset-0 bg-[radial-gradient(circle,var(--color-text)_0.7px,transparent_1.2px)] bg-size-[5cqi_5cqi] opacity-25 [mask-image:radial-gradient(circle_at_100%_0%,black,transparent_75%)]" />
    <span className="absolute start-[6cqi] top-[6cqi] flex h-[6.5cqi] text-muted">
      <Logo isCurrentColour className="h-full" />
    </span>
    <span className="absolute bottom-[5cqi] start-[7cqi] text-[24cqi] font-semibold leading-none tracking-tighter text-text/80">
      {monogramOf(title)}
    </span>
  </span>
);

MonogramArt.displayName = "MonogramArt";

export { MonogramArt };
