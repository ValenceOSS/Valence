import { hexOfHsv } from '@ValenceCore/functions/hexOfHsv';

const DIMMEST = 0.45;

const BRIGHTEST = 0.9;

/**
 * Turns a picture's average colour into a profile's colour: its hue and how much colour it has
 * kept, its brightness held between the gloom of a dark photograph and the glare of a pale one, so
 * the colour still shows as lights and behind letters.
 *
 * @param channels - The average red, green and blue, each from 0 to 255.
 * @returns The colour as `#rrggbb`.
 */
const profileColourOf = ([red, green, blue]: readonly [number, number, number]): string => {
  const most = Math.max(red, green, blue);
  const range = most - Math.min(red, green, blue);
  const hue =
    range === 0
      ? 0
      : most === red
        ? (((green - blue) / range + 6) % 6) * 60
        : most === green
          ? ((blue - red) / range + 2) * 60
          : ((red - green) / range + 4) * 60;

  return hexOfHsv(
    hue,
    most === 0 ? 0 : range / most,
    Math.min(Math.max(most / 255, DIMMEST), BRIGHTEST),
  );
};

export { profileColourOf };
