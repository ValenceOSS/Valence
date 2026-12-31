import { motion, useIsPresent, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceUI/animations/reveal";
import type { EasedSwapFaceProps } from "@ValenceUI/EasedSwapFace.types";

/**
 * One of the things an eased swap shows, fading in as it arrives and out as it goes; once it is on
 * its way out it can no longer be reached, so nothing lands on what is going.
 *
 * @param children - What it holds.
 * @param ref - Handed on, so it can be laid over what replaces it as it leaves.
 */
const EasedSwapFace = ({ children, ref }: EasedSwapFaceProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isPresent = useIsPresent();

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={revealTransition(prefersReducedMotion)}
      inert={!isPresent}
      data-eased-swap-face
    >
      {children}
    </motion.div>
  );
};

EasedSwapFace.displayName = "EasedSwapFace";

export { EasedSwapFace };
