import { useHowLargeToDraw } from '@ValenceMobile/hooks/useHowLargeToDraw';

const ON_A_TABLET = 1.8;

/**
 * How much taller than on a phone a title's lettering is drawn, which on a tablet is well beyond
 * the step everything else takes, since the artwork it stands on grows with the width of the screen
 * and lettering a step larger is lost on it.
 *
 * @returns What a phone's height for the lettering is multiplied by: one on a phone.
 */
const useLogoGrows = (): number => (useHowLargeToDraw() === 1 ? 1 : ON_A_TABLET);

export { useLogoGrows };
