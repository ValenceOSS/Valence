import { cn } from "@ValenceLabs/core/functions/cn";
import type { DotFieldProps } from "@ValenceLabs/core/components/DotField/DotField.types";

const FADES = {
  top: "[mask-image:linear-gradient(to_bottom,black_0%,black_25%,transparent_100%)]",
  topEnd:
    "[mask-image:radial-gradient(ellipse_at_100%_0%,black_0%,black_15%,transparent_70%)] rtl:[mask-image:radial-gradient(ellipse_at_0%_0%,black_0%,black_15%,transparent_70%)]",
} as const;

/**
 * A fine grid of dots in the text colour, fading out from the top or from the top's far corner, laid
 * behind what it decorates.
 *
 * @param fadesFrom - Where the dots are strongest before they fade away.
 */
const DotField = ({ fadesFrom = "top", className }: DotFieldProps) => (
  <div
    aria-hidden
    className={cn(
      "pointer-events-none absolute bg-[length:6px_6px] bg-[radial-gradient(circle,var(--color-text)_0.8px,transparent_1.3px)]",
      FADES[fadesFrom],
      className,
    )}
  />
);

DotField.displayName = "DotField";

export { DotField };
