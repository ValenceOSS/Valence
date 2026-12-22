import type { LogoTone, LogoCanvas } from './ProgrammeGuide.types';

const SAMPLE = 24;

const drawn = (): LogoCanvas | null => {
  const canvas = document.createElement('canvas');

  canvas.width = SAMPLE;
  canvas.height = SAMPLE;

  return canvas.getContext('2d', { willReadFrequently: true });
};

/**
 * Whether a loaded logo is mostly dark or mostly light, from the average brightness of its
 * opaque pixels, so a plate can be set behind one that would vanish into the guide; nothing where
 * it is in between or cannot be read.
 *
 * @param image - The logo, loaded.
 * @param canvasOf - Where it is drawn to be read, a small canvas of the page's own unless given.
 * @returns `dark`, `light`, or nothing.
 */
const toneOfLogo = (
  image: HTMLImageElement,
  canvasOf: () => LogoCanvas | null = drawn,
): LogoTone => {
  const context = canvasOf();

  if (context === null) {
    return null;
  }

  try {
    context.drawImage(image, 0, 0, SAMPLE, SAMPLE);

    const { data } = context.getImageData(0, 0, SAMPLE, SAMPLE);
    let total = 0;
    let counted = 0;

    for (let at = 0; at < data.length; at += 4) {
      if (Number(data[at + 3]) > 128) {
        total +=
          0.2126 * Number(data[at]) + 0.7152 * Number(data[at + 1]) + 0.0722 * Number(data[at + 2]);
        counted += 1;
      }
    }

    if (counted === 0) {
      return null;
    }

    const brightness = total / counted / 255;

    return brightness < 0.3 ? 'dark' : brightness > 0.8 ? 'light' : null;
  } catch {
    return null;
  }
};

export { toneOfLogo };
