import type { LogoCanvas, LogoReading } from './ProgrammeGuide.types';

const SAMPLE = 64;

const SEEN = 128;

const drawn = (): LogoCanvas | null => {
  const canvas = document.createElement('canvas');

  canvas.width = SAMPLE;
  canvas.height = SAMPLE;

  return canvas.getContext('2d', { willReadFrequently: true });
};

/**
 * Reads a loaded logo: whether it is mostly dark or mostly light, from the average brightness of
 * its opaque pixels, so a plate can be set behind one that would vanish into the guide; and the
 * empty margin around what is drawn, as a crop, so every logo fills its box alike.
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
    const bounds = { top: SAMPLE, left: SAMPLE, bottom: -1, right: -1 };
    let total = 0;
    let counted = 0;

    for (let at = 0; at < data.length; at += 4) {
      if (Number(data[at + 3]) > SEEN) {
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
    const share = (pixels: number) => Math.round((pixels / SAMPLE) * 100);
    const margins = [
      share(bounds.top),
      share(SAMPLE - 1 - bounds.right),
      share(SAMPLE - 1 - bounds.bottom),
      share(bounds.left),
    ];

    return {
      tone: brightness < 0.3 ? 'dark' : brightness > 0.8 ? 'light' : null,
      crop: margins.some((margin) => margin > 2)
        ? `inset(${margins.map((margin) => `${margin.toString()}%`).join(' ')})`
        : null,
    };
  } catch {
    return null;
  }
};

export { readLogo };
