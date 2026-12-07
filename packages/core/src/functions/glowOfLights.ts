import { channelsOf } from '@ValenceCore/functions/channelsOf';
import { hexOfHsv } from '@ValenceCore/functions/hexOfHsv';

const TOO_GREY = 0.12;

const AT_LEAST_THIS_BRIGHT = 0.78;

const AT_LEAST_THIS_RICH = 0.55;

/**
 * The colour a picture glows: the most vivid of the lights read from it, weighing how rich and how
 * bright each is and how much of the picture it covers, lifted to be bright and rich enough to light
 * a page — or nothing, where the picture is too nearly grey to glow any colour of its own.
 *
 * @param lights - The lights read from the picture.
 * @returns The colour, as `#rrggbb`, or nothing.
 */
const glowOfLights = (
  lights: readonly { colour: string; weight?: number | undefined }[],
): string | null => {
  const scored = lights.flatMap((light) => {
    const channels = channelsOf(light.colour);

    if (channels === null) {
      return [];
    }

    const [red, green, blue] = channels.map((part) => part / 255);
    const most = Math.max(red ?? 0, green ?? 0, blue ?? 0);
    const least = Math.min(red ?? 0, green ?? 0, blue ?? 0);
    const chroma = most - least;

    return [
      {
        chroma,
        most,
        red: red ?? 0,
        green: green ?? 0,
        blue: blue ?? 0,
        score: chroma * (0.5 + most / 2) * (light.weight ?? 1),
      },
    ];
  });
  const best = scored.reduce<(typeof scored)[number] | null>(
    (found, one) => (found === null || one.score > found.score ? one : found),
    null,
  );

  if (best === null || best.chroma < TOO_GREY) {
    return null;
  }

  const { red, green, blue, most, chroma } = best;
  const sector =
    most === red
      ? ((green - blue) / chroma + 6) % 6
      : most === green
        ? (blue - red) / chroma + 2
        : (red - green) / chroma + 4;

  return hexOfHsv(
    sector * 60,
    Math.max(chroma / most, AT_LEAST_THIS_RICH),
    Math.max(most, AT_LEAST_THIS_BRIGHT),
  );
};

export { glowOfLights };
