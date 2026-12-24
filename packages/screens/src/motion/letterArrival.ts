import type { MotionProps } from 'motion/react';

const LETTER_REST = { opacity: 1, y: 0 };

const LETTER_SPRING = { type: 'spring', stiffness: 380, damping: 22 } as const;

/**
 * How one letter of a word rises into place after the letters before it, or simply sits there for
 * whoever asked for stillness.
 *
 * @param delay - How long it waits, in seconds.
 * @param isStill - Whether it should simply be there.
 * @returns The letter's motion.
 */
const letterArrival = (
  delay: number,
  isStill: boolean,
): Pick<MotionProps, 'initial' | 'animate' | 'transition'> =>
  isStill
    ? { initial: false, animate: LETTER_REST }
    : {
        initial: { opacity: 0, y: 8 },
        animate: LETTER_REST,
        transition: { ...LETTER_SPRING, delay },
      };

export { letterArrival };
