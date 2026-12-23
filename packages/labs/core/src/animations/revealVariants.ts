import { fadeVariants } from '@ValenceLabs/core/animations/fadeVariants';
import { riseVariants } from '@ValenceLabs/core/animations/riseVariants';

/**
 * Picks how something arrives: rising into place, or only fading for somebody who asked for less
 * movement.
 *
 * @param prefersReducedMotion - What the system reports, which is null until it has been read.
 * @returns The variants to hand a Motion component.
 */
const revealVariants = (
  prefersReducedMotion: boolean | null,
): typeof fadeVariants | typeof riseVariants =>
  prefersReducedMotion === true ? fadeVariants : riseVariants;

export { revealVariants };
