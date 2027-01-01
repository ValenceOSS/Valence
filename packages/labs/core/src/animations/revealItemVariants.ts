import { bounceSpring } from "@ValenceLabs/core/animations/bounceSpring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";

const STAGGER_STEP = 0.045;

const STAGGER_CEILING = 0.42;

const HEADING_LEAD = 0.06;

const RISE = 18;

const POP = 0.92;

/**
 * How one item of a group arrives: just after the one before it, rising from a little smaller and
 * landing with a small overshoot, and leaving in the same order at twice the speed. The wait stops
 * growing past a ceiling, so a long list is not still arriving once somebody is reading it.
 * Somebody who asked for less movement sees each only fade.
 *
 * @param prefersReducedMotion - What the system reports, which is null until it has been read.
 * @returns The variants to hand a Motion component, which take the item's place in the group.
 */
const revealItemVariants = (prefersReducedMotion: boolean | null) => {
  const isStill = prefersReducedMotion === true;
  const waitOf = (index: number): number => Math.min(index * STAGGER_STEP, STAGGER_CEILING);

  return {
    hidden: isStill ? { opacity: 0 } : { opacity: 0, y: RISE, scale: POP },
    shown: (index: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: isStill
        ? { ...stillTransition, delay: waitOf(index) }
        : { ...bounceSpring, delay: HEADING_LEAD + waitOf(index) },
    }),
    gone: (index: number) => ({
      opacity: 0,
      y: isStill ? 0 : -RISE,
      transition: { ...stillTransition, delay: waitOf(index) / 2 },
    }),
  };
};

export { revealItemVariants };
