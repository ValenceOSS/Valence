import { cn } from "@ValenceLabs/core/functions/cn";
import { namePaint } from "@ValenceLabs/core/components/StyledName/namePaint";
import type { StyledNameProps } from "@ValenceLabs/core/components/StyledName/StyledName.types";

/**
 * A name in the style somebody chose for it: a typeface, one colour or a gradient, and a glow,
 * a shadow or an outline. Anything not chosen is left to whatever the name sits in.
 *
 * @param children - The name.
 * @param family - The typeface, as a CSS font family.
 * @param weight - How heavy it is.
 * @param colour - Its colour.
 * @param to - A second colour to run a gradient to.
 * @param effect - The effect around its letters.
 * @param className - Classes for the name, such as its size.
 */
const StyledName = ({
  children,
  family,
  weight,
  colour,
  to,
  effect,
  className,
}: StyledNameProps) => (
  <span
    className={cn("v-styled-name inline-block max-w-full truncate", className)}
    style={namePaint({ family, weight, colour, to, effect })}
  >
    {children}
  </span>
);

StyledName.displayName = "StyledName";

export { StyledName };
