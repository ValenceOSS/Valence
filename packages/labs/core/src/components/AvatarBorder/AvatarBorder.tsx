import { cn } from "@ValenceLabs/core/functions/cn";
import { borderPaint } from "@ValenceLabs/core/components/AvatarBorder/borderPaint";
import type { AvatarBorderProps } from "@ValenceLabs/core/components/AvatarBorder/AvatarBorder.types";

/**
 * A border around a round picture such as an Avatar, of the kind and colours somebody chose: a
 * ring, a gradient ring, a glow, a dashed line or two rings. Its weight follows the --bw custom
 * property, three pixels unless the caller sets another, so a large picture can wear a heavier one.
 *
 * @param kind - The kind of border, or none.
 * @param colour - Its colour.
 * @param to - Its second colour, for the kinds that take two; the first again when not given.
 * @param children - The picture.
 * @param className - Classes for the border, such as its size.
 */
const AvatarBorder = ({ kind, colour, to = colour, children, className }: AvatarBorderProps) => (
  <span
    data-border={kind ?? "none"}
    className={cn(
      "v-avatar-border [corner-shape:round] relative inline-grid shrink-0 rounded-[50%] [--bw:3px] *:size-full *:min-h-0 *:min-w-0",
      className,
    )}
    style={borderPaint(kind, colour, to)}
  >
    {children}
  </span>
);

AvatarBorder.displayName = "AvatarBorder";

export { AvatarBorder };
