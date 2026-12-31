import type {
  LogoCrop,
  LogoPainter,
} from "@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types";

const LONGEST = 320;

const painted = (width: number, height: number): LogoPainter | null => {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  return context === null ? null : { context, toDataURL: () => canvas.toDataURL("image/png") };
};

/**
 * Draws the part of a loaded logo that holds what it draws onto a picture of its own, so the
 * logo fills its box without the empty margin around it, in every browser.
 *
 * @param image - The logo, loaded.
 * @param crop - The part to keep, as shares of the picture.
 * @param painterOf - Where the part is drawn, a canvas of the page's own unless given.
 * @returns The part as an address to show, or nothing where it cannot be drawn.
 */
const cropLogo = (
  image: HTMLImageElement,
  crop: LogoCrop,
  painterOf: (width: number, height: number) => LogoPainter | null = painted,
): string | null => {
  const width = crop.width * image.naturalWidth;
  const height = crop.height * image.naturalHeight;

  if (width < 1 || height < 1) {
    return null;
  }

  const scale = Math.min(1, LONGEST / Math.max(width, height));
  const painter = painterOf(Math.round(width * scale), Math.round(height * scale));

  if (painter === null) {
    return null;
  }

  try {
    painter.context.drawImage(
      image,
      crop.x * image.naturalWidth,
      crop.y * image.naturalHeight,
      width,
      height,
      0,
      0,
      Math.round(width * scale),
      Math.round(height * scale),
    );

    return painter.toDataURL();
  } catch {
    return null;
  }
};

export { cropLogo };
