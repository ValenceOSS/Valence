import type { Variants } from 'motion/react';
import { easeOut } from '@ValenceLabs/core/animations/easeOut';

const SLIDE = 56;

/**
 * Moves one step out and the next in along a line, blurring as each goes, or only fading where motion is reduced.
 *
 * @param prefersReducedMotion - Whether the person asked for less motion.
 * @param along - Which way the steps lie.
 * @returns Variants for entering, standing and leaving, given the direction of travel as their custom value.
 */
const stepSlide = (prefersReducedMotion: boolean | null, along: 'x' | 'y' = 'x'): Variants => {
  const by = (distance: number) => (along === 'x' ? { x: distance } : { y: distance });
  if (prefersReducedMotion === true) {
    return { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } };
  }
  return {
    enter: (direction: number) => ({ opacity: 0, ...by(direction * SLIDE), filter: 'blur(6px)' }),
    center: { opacity: 1, ...by(0), filter: 'blur(0px)' },
    exit: (direction: number) => ({
      opacity: 0,
      ...by(direction * -SLIDE),
      filter: 'blur(6px)',
      transition: { duration: 0.18, ease: easeOut },
    }),
  };
};

export { stepSlide };
