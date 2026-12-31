import { channelsOf } from "@ValenceCore/functions/channelsOf";

const DEPTHS = [0.06, 0.37, 0.8, 1] as const;

const TOWARDS_WHITE = 0.45;

/**
 * The dithered gradient's colours, from the darkest to the lightest, drawn from one colour in place
 * of Valence's blues: near black, deepening through the colour itself, to a pale wash of it.
 *
 * @param colour - The colour to run through, as a hex code.
 * @returns The stops darkest first, or nothing where the colour cannot be read.
 */
const ditherStopsOf = (colour: string): (readonly [number, number, number])[] | null => {
  const channels = channelsOf(colour);

  if (channels === null) {
    return null;
  }

  const [red, green, blue] = channels;
  const darker = DEPTHS.map(
    (depth) =>
      [
        Math.round(10 + (red - 10) * depth),
        Math.round(10 + (green - 10) * depth),
        Math.round(10 + (blue - 10) * depth),
      ] as const,
  );
  const paler = [
    Math.round(red + (255 - red) * TOWARDS_WHITE),
    Math.round(green + (255 - green) * TOWARDS_WHITE),
    Math.round(blue + (255 - blue) * TOWARDS_WHITE),
  ] as const;

  return [...darker, paler];
};

export { ditherStopsOf };
