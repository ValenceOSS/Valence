import { DRAWN_LARGER } from '@ValenceMobile/platform/DRAWN_LARGER';

/**
 * How much larger than on a phone everything is drawn, which on a tablet is a step up, since one is
 * held further away and words and controls drawn at a phone's size are lost across it. Every size a
 * style declares is drawn larger already; this is for a size worked out as the app runs from one of
 * a phone's, so it keeps in step with them.
 *
 * @returns What a phone's sizes are multiplied by: one on a phone.
 */
const useHowLargeToDraw = (): number => DRAWN_LARGER;

export { useHowLargeToDraw };
