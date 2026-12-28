import { bounceSpring } from '@ValenceLabs/core/animations/bounceSpring';
import { heavySpring } from '@ValenceLabs/core/animations/heavySpring';
import { spring } from '@ValenceLabs/core/animations/spring';
import { stillTransition } from '@ValenceLabs/core/animations/stillTransition';

/**
 * Picks the curve something arrives on: a spring by its weight, or a brief fade for somebody who
 * asked for less movement.
 *
 * @param prefersReducedMotion - What the system reports, which is null until it has been read.
 * @param weight - Whether it is an ordinary thing, a large one, or one that lands with an overshoot.
 * @returns The transition to hand a Motion component.
 */
const revealTransition = (
  prefersReducedMotion: boolean | null,
  weight: 'light' | 'heavy' | 'bouncy' = 'light',
): typeof stillTransition | typeof bounceSpring | typeof heavySpring | typeof spring => {
  if (prefersReducedMotion === true) {
    return stillTransition;
  }

  if (weight === 'bouncy') {
    return bounceSpring;
  }

  return weight === 'heavy' ? heavySpring : spring;
};

export { revealTransition };
