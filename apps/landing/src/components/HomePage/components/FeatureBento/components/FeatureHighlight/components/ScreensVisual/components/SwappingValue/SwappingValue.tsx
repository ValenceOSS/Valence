import { AnimatePresence, motion } from 'motion/react';
import type { SwappingValueProps } from './SwappingValue.types';

const SWAP = { duration: 0.24, ease: [0.23, 1, 0.32, 1] } as const;

/**
 * A value that changes by sliding the old one up and out as the new one slides up and in.
 *
 * @param id - What the value is now; a new one sets the swap off.
 * @param children - The value as drawn.
 */
const SwappingValue = ({ id, children }: SwappingValueProps) => (
  <span className="relative inline-flex overflow-hidden">
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={id}
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -10, opacity: 0 }}
        transition={SWAP}
        className="inline-flex"
      >
        {children}
      </motion.span>
    </AnimatePresence>
  </span>
);

SwappingValue.displayName = 'SwappingValue';

export { SwappingValue };
