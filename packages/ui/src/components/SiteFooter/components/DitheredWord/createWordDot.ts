import type { WordDotPlace } from './DitheredWord.types';

const REACH = 150;
const RIPPLE_MS_PER_PX = 0.9;
const STIFFNESS = 0.00018;
const DAMPING = 0.022;

type Trace = { at: number; x: number; y: number } | null;

type WordDot = WordDotPlace & {
  level: number;
  velocity: number;
  step: (now: number, elapsed: number, traceAt: (at: number) => Trace, isStill: boolean) => boolean;
};

/**
 * One dot of a dotted word with its own small wait: it answers to where the pointer was a moment
 * ago, longer the further away it was, and springs to the size that nearness asks for.
 *
 * @param place - Where it sits and how bright it is.
 * @param lag - Its own wait on top of the ripple, in milliseconds.
 * @returns The dot, which steps itself and says whether it is still moving.
 */
const createWordDot = (place: WordDotPlace, lag: number): WordDot => {
  const dot: WordDot = {
    ...place,
    level: 0,
    velocity: 0,
    step: (now, elapsed, traceAt, isStill) => {
      const seen = traceAt(now - lag);
      const reach = seen === null ? REACH : Math.hypot(dot.x - seen.x, dot.y - seen.y);
      const then = reach < REACH ? traceAt(now - lag - reach * RIPPLE_MS_PER_PX) : seen;
      const distance = then === null ? REACH : Math.hypot(dot.x - then.x, dot.y - then.y);
      const near = Math.max(0, 1 - distance / REACH);
      const target = near * near * (3 - 2 * near);

      if (isStill) {
        dot.level = target;
        dot.velocity = 0;

        return false;
      }

      dot.velocity += ((target - dot.level) * STIFFNESS - dot.velocity * DAMPING) * elapsed;
      dot.level += dot.velocity * elapsed;

      if (Math.abs(target - dot.level) < 0.003 && Math.abs(dot.velocity) < 0.00005) {
        dot.level = target;
        dot.velocity = 0;

        return false;
      }

      return true;
    },
  };

  return dot;
};

export { createWordDot };
export type { Trace, WordDot };
