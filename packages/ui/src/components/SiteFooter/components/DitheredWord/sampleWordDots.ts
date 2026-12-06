import type { WordDotPlace } from './DitheredWord.types';

/**
 * Finds where a grid of dots falls inside a word set in the element's own font, each with how
 * bright it sits, fading towards the foot.
 *
 * @param holder - The element the word fills, whose computed font and size are used.
 * @param word - What it spells.
 * @param pitch - The distance between dots, in CSS pixels.
 * @returns Where each dot goes.
 */
const sampleWordDots = (holder: HTMLElement, word: string, pitch: number): WordDotPlace[] => {
  const width = holder.clientWidth;
  const height = holder.clientHeight;
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

  if (pen === null || width === 0 || height === 0) {
    return [];
  }

  const style = getComputedStyle(holder);

  pen.canvas.width = width;
  pen.canvas.height = height;
  pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  pen.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
  pen.textAlign = 'center';
  pen.textBaseline = 'top';
  pen.fillText(word, width / 2, 0);

  const pixels = pen.getImageData(0, 0, width, height).data;
  const places: WordDotPlace[] = [];

  for (let y = pitch / 2; y < height; y += pitch) {
    for (let x = pitch / 2; x < width; x += pitch) {
      if ((pixels[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] ?? 0) > 127) {
        const depth = y / height;

        places.push({ x, y, shade: depth < 0.55 ? 1 : Math.max(0.3, 1 - (depth - 0.55) / 0.8) });
      }
    }
  }

  return places;
};

export { sampleWordDots };
