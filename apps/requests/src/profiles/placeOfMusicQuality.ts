import type { MusicQuality } from '@ValenceContracts/schemas/ParsedRelease';
import { LOSSLESS_QUALITIES } from '@ValenceRequests/profiles/LOSSLESS_QUALITIES';

/**
 * Where a music quality stands among those a profile takes, counting every lossless one at the
 * place of the first lossless one taken, since a 24-bit FLAC, a FLAC and an ALAC sound the same
 * and only their sizes differ, so which is easiest to fetch decides between them.
 *
 * @param value - The quality.
 * @param choices - The qualities the profile takes, best first.
 * @returns Its place counted from the start, or null where the profile does not take it.
 */
const placeOfMusicQuality = (
  value: MusicQuality,
  choices: readonly MusicQuality[],
): number | null => {
  const place = choices.indexOf(value);

  if (place === -1) {
    return null;
  }

  return LOSSLESS_QUALITIES.has(value)
    ? choices.findIndex((choice) => LOSSLESS_QUALITIES.has(choice))
    : place;
};

export { placeOfMusicQuality };
