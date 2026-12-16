import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { cn } from '@ValenceUI/cn';
import { EasedSwapFace } from './components/EasedSwapFace/EasedSwapFace';
import type { EasedSwapProps } from './EasedSwap.types';

/**
 * One thing giving way to another in the same place, such as a button opening into the form it
 * stands for: the old fades as the new arrives, and the space eases to the new one's height rather
 * than jumping. For somebody who asked for less movement the swap is simply made.
 *
 * @param showing - Which thing is shown; a change of it is a swap.
 * @param children - What the thing shown holds.
 * @param className - Extra classes for the caller's own layout.
 */
const EasedSwap = ({ showing, children, className }: EasedSwapProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const inside = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');

  useLayoutEffect(() => {
    const element = inside.current;

    if (element === null || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const watching = new ResizeObserver(() => {
      setHeight(element.offsetHeight);
    });

    watching.observe(element);

    return () => {
      watching.disconnect();
    };
  }, []);

  return (
    <motion.div
      className={cn('relative -m-1 overflow-hidden', className)}
      initial={false}
      animate={{ height }}
      transition={revealTransition(prefersReducedMotion)}
    >
      <div ref={inside} className="relative p-1">
        <AnimatePresence mode="popLayout" initial={false}>
          <EasedSwapFace key={showing}>{children}</EasedSwapFace>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

EasedSwap.displayName = 'EasedSwap';

export { EasedSwap };
