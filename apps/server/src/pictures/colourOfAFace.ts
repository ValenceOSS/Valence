import sharp from 'sharp';
import { colourfulAverageOf } from '@ValenceCore/functions/colourfulAverageOf';
import { profileColourOf } from '@ValenceCore/functions/profileColourOf';

const ACROSS = 32;

/**
 * Works out a profile's colour from its picture as it is shown, from its average with its most
 * colourful parts counting for the most and what is see-through not counting, from its first frame
 * where it moves.
 *
 * @param picture - The picture, in any form the server keeps one.
 * @returns The colour as `#rrggbb`, or nothing where the picture cannot be read or shows nothing.
 */
const colourOfAFace = async (picture: Uint8Array): Promise<string | null> => {
  const pixels = await sharp(picture)
    .resize(ACROSS, ACROSS, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer()
    .catch(() => null);
  const average = pixels === null ? null : colourfulAverageOf(pixels);

  return average === null ? null : profileColourOf(average);
};

export { colourOfAFace };
