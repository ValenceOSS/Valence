import { FACE_SIDE } from '@ValenceMobile/components/AFace/FACE_SIDE';

const ON_A_TABLET = 150;

/**
 * How wide a face on the wall of faces is: on a tablet well beyond the step everything else takes,
 * since the faces are what that screen is for and a few rows more to scroll cost nothing there.
 *
 * @param larger - How much larger than on a phone everything is drawn.
 * @returns How wide each face is.
 */
const wallFaceSide = (larger: number): number => (larger === 1 ? FACE_SIDE : ON_A_TABLET);

export { wallFaceSide };
