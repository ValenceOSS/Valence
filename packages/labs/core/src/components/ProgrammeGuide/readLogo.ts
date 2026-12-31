import type {
  LogoCanvas,
  LogoReading,
} from "@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types";

const SAMPLE = 64;

const SEEN = 128;

const NEAR = 48;

const drawn = (): LogoCanvas | null => {
  const canvas = document.createElement("canvas");

  canvas.width = SAMPLE;
  canvas.height = SAMPLE;

  return canvas.getContext("2d", { willReadFrequently: true });
};

/**
 * Reads a loaded logo: whether what it draws is mostly dark or mostly light, so a plate can be set
 * behind one that would vanish into the guide; and where it draws, as a share of the picture, so
 * the empty margin around it can be cropped away and every logo fill its box alike. A margin is
 * what is see-through, or what matches the colour in the corner where the logo has a solid ground.
 *
 * @param image - The logo, loaded.
 * @param canvasOf - Where it is drawn to be read, a small canvas of the page's own unless given.
 * @returns What was read, or nothing where the logo cannot be read or holds nothing opaque.
 */
const readLogo = (
  image: HTMLImageElement,
  canvasOf: () => LogoCanvas | null = drawn,
): LogoReading | null => {
  const context = canvasOf();

  if (context === null) {
    return null;
  }

  try {
    context.drawImage(image, 0, 0, SAMPLE, SAMPLE);

    const { data } = context.getImageData(0, 0, SAMPLE, SAMPLE);
    const corner = [Number(data[0]), Number(data[1]), Number(data[2]), Number(data[3])];
    const isBackdrop = (at: number) =>
      Number(data[at + 3]) <= SEEN ||
      (Number(corner[3]) > SEEN &&
        Math.abs(Number(data[at]) - Number(corner[0])) +
          Math.abs(Number(data[at + 1]) - Number(corner[1])) +
          Math.abs(Number(data[at + 2]) - Number(corner[2])) <
          NEAR);
    const bounds = { top: SAMPLE, left: SAMPLE, bottom: -1, right: -1 };
    let total = 0;
    let counted = 0;

    for (let at = 0; at < data.length; at += 4) {
      if (!isBackdrop(at)) {
        const x = (at / 4) % SAMPLE;
        const y = Math.floor(at / 4 / SAMPLE);

        bounds.top = Math.min(bounds.top, y);
        bounds.left = Math.min(bounds.left, x);
        bounds.bottom = Math.max(bounds.bottom, y);
        bounds.right = Math.max(bounds.right, x);
        total +=
          0.2126 * Number(data[at]) + 0.7152 * Number(data[at + 1]) + 0.0722 * Number(data[at + 2]);
        counted += 1;
      }
    }

    if (counted === 0) {
      return null;
    }

    const brightness = total / counted / 255;
    const left = Math.max(bounds.left - 1, 0) / SAMPLE;
    const top = Math.max(bounds.top - 1, 0) / SAMPLE;
    const right = Math.min(bounds.right + 2, SAMPLE) / SAMPLE;
    const bottom = Math.min(bounds.bottom + 2, SAMPLE) / SAMPLE;
    const crop = { x: left, y: top, width: right - left, height: bottom - top };

    return {
      tone: brightness < 0.3 ? "dark" : brightness > 0.8 ? "light" : null,
      crop: crop.width * crop.height > 0.92 ? null : crop,
    };
  } catch {
    return null;
  }
};

export { readLogo };
