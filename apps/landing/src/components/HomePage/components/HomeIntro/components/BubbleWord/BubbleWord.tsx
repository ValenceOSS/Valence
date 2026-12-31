import { motion, useReducedMotionConfig } from "motion/react";
import type { BubbleWordProps } from "@ValenceLanding/components/HomePage/components/HomeIntro/components/BubbleWord/BubbleWord.types";

const STAGGER_SECONDS = 0.03;

const STARTS_AFTER_SECONDS = 0.15;

/**
 * One word of a headline whose letters bubble up into place one after another once asked to show,
 * kept whole on its line, its letters hidden from assistive technology for the headline to name.
 *
 * @param word - The word to draw.
 * @param from - How many letters of the headline come before it, so its letters follow theirs.
 * @param isShown - Whether its letters have bubbled in.
 */
const BubbleWord = ({ word, from, isShown }: BubbleWordProps) => {
  const isStill = useReducedMotionConfig() === true;

  return (
    <span aria-hidden className="inline-block whitespace-nowrap">
      {[...word].map((letter, at) => (
        <motion.span
          // oxlint-disable-next-line react/no-array-index-key -- A letter's place in a fixed word is what it is.
          key={at}
          className="inline-block origin-bottom"
          initial={isStill ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: "0.25em" }}
          animate={
            isShown
              ? { opacity: 1, scale: 1, y: 0 }
              : isStill
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.5, y: "0.25em" }
          }
          transition={
            isStill
              ? { duration: 0.2, delay: STARTS_AFTER_SECONDS }
              : {
                  type: "spring",
                  duration: 0.5,
                  bounce: 0.35,
                  delay: STARTS_AFTER_SECONDS + (from + at) * STAGGER_SECONDS,
                }
          }
        >
          {letter}
        </motion.span>
      ))}
    </span>
  );
};

BubbleWord.displayName = "BubbleWord";

export { BubbleWord };
