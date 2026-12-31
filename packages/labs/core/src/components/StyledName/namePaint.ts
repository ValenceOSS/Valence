import type { CSSProperties } from "react";
import type { StyledNameEffect } from "@ValenceLabs/core/components/StyledName/StyledName.types";

type NamePaint = {
  family?: string | undefined;
  weight?: number | undefined;
  colour?: string | undefined;
  to?: string | null | undefined;
  effect?: StyledNameEffect | undefined;
};

/**
 * How a name is painted in the style somebody chose: its typeface, one colour or a gradient across
 * its letters, and a glow, a drop shadow or an outline. The effects are drawn as filters and
 * strokes, which a gradient's see-through letters keep, rather than as text shadows, which show
 * through them.
 *
 * @param paint - The style.
 * @returns The style to paint the name with.
 */
const namePaint = ({ family, weight, colour, to, effect = "none" }: NamePaint): CSSProperties => ({
  ...(family === undefined ? {} : { fontFamily: family }),
  ...(weight === undefined ? {} : { fontWeight: weight }),
  ...(colour === undefined
    ? {}
    : to === null || to === undefined
      ? { color: colour }
      : {
          backgroundImage: `linear-gradient(90deg, ${colour}, ${to})`,
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          color: "transparent",
        }),
  ...(effect === "glow"
    ? { filter: `drop-shadow(0 0 6px ${colour ?? "currentColor"})` }
    : effect === "shadow"
      ? { filter: "drop-shadow(0 2px 0 rgb(0 0 0 / 0.55))" }
      : effect === "outline"
        ? { WebkitTextStroke: "0.06em rgb(0 0 0 / 0.7)", paintOrder: "stroke fill" }
        : {}),
});

export { namePaint };
