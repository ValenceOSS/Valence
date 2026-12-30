import { LOOK_COLOURS } from '@ValenceClient/profiles/LOOK_COLOURS';
import { PROFILE_GRADIENTS } from '@ValenceClient/profiles/PROFILE_GRADIENTS';

/**
 * Finds the colour a theme starting from a profile's own colour should end in: the far end of the
 * gradient that colour begins, or a deep shade when it begins none.
 */
const themeEndFor = (colour: string): string =>
  PROFILE_GRADIENTS.find((gradient) => gradient.from === colour)?.to ?? LOOK_COLOURS.dark;

export { themeEndFor };
