import type { CSSProperties } from "react";
import type { AvatarBorderKind } from "@ValenceLabs/core/components/AvatarBorder/AvatarBorder.types";

/**
 * How a border of a kind is painted around a round picture, in the colours chosen: a solid ring, a
 * ring that turns from one colour to the other, a ring that glows, a dashed line kept apart from
 * the picture, or two rings, one in each colour.
 *
 * @param kind - The kind of border, or none.
 * @param colour - Its colour.
 * @param to - Its second colour.
 * @returns The style to paint it with.
 */
const borderPaint = (kind: AvatarBorderKind | null, colour: string, to: string): CSSProperties => {
  switch (kind) {
    case "ring":
      return { padding: "var(--bw)", background: colour };
    case "gradient":
      return {
        padding: "var(--bw)",
        background: `conic-gradient(from 210deg, ${colour}, ${to}, ${colour})`,
      };
    case "glow":
      return {
        padding: "var(--bw)",
        background: colour,
        boxShadow: `0 0 calc(var(--bw) * 4) calc(var(--bw) / 2) ${colour}, 0 0 calc(var(--bw) * 9) ${to}`,
      };
    case "dashed":
      return { outline: `var(--bw) dashed ${colour}`, outlineOffset: "var(--bw)" };
    case "double":
      return {
        boxShadow: `0 0 0 var(--bw) ${colour}`,
        outline: `var(--bw) solid ${to}`,
        outlineOffset: "calc(var(--bw) * 2)",
      };
    case null:
      return {};
  }
};

export { borderPaint };
