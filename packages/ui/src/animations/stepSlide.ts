import { easeOut } from '@ValenceUI/animations/reveal';
import type { Variants } from 'motion/react';

const SLIDE = 56;

/**
 * How one step of a run of steps — a wizard, a dialog that goes deeper — gives way to the next:
 * arriving from the side it was reached from and leaving by the other, softly blurred, or simply
 * fading for somebody who asked for less movement.
 *
 * @param prefersReducedMotion - What the system reports, which is null until it has been read.
 * @returns The variants, which take the direction of travel: 1 on, -1 back.
 */
const stepSlide = (prefersReducedMotion: boolean | null): Variants =>
  prefersReducedMotion === true
    ? { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        enter: (direction: number) => ({
          opacity: 0,
          x: direction * SLIDE,
          filter: 'blur(6px)',
        }),
        center: { opacity: 1, x: 0, filter: 'blur(0px)' },
        exit: (direction: number) => ({
          opacity: 0,
          x: direction * -SLIDE,
          filter: 'blur(6px)',
          transition: { duration: 0.18, ease: easeOut },
        }),
      };

export { stepSlide };
