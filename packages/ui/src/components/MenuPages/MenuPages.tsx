import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { spring } from '@ValenceUI/animations/reveal';
import { cn } from '@ValenceUI/cn';
import { MenuPage } from './components/MenuPage/MenuPage';
import type { MenuPagesProps } from './MenuPages.types';

/**
 * The pages of a menu whose rows lead to pages of their own, such as the filters behind one choice
 * or the settings of what is playing: the page going deeper arrives from the side it is reached from
 * while the one it replaces leaves by the other, and back runs the other way, and the menu eases to
 * the size of the page it now shows rather than jumping. A menu whose width follows its rows grows
 * to the widest page shown while it is open and does not shrink again, so the way back stays where
 * it was. For somebody who asked for less movement the pages only fade, and the size simply changes.
 *
 * @param page - Which page is showing.
 * @param direction - Which way the menu last travelled: 1 deeper, -1 back.
 * @param fitsWidth - Whether the menu's width follows its rows rather than being set.
 * @param children - What the page showing holds.
 * @param className - Extra classes for the caller's own layout.
 */
const MenuPages = ({ page, direction, fitsWidth = false, children, className }: MenuPagesProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const inside = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number | 'auto'; height: number | 'auto' }>({
    width: 'auto',
    height: 'auto',
  });

  useLayoutEffect(() => {
    const element = inside.current;

    if (element === null || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const watching = new ResizeObserver(() => {
      setSize({ width: fitsWidth ? element.offsetWidth : 'auto', height: element.offsetHeight });
    });

    watching.observe(element);

    return () => {
      watching.disconnect();
    };
  }, [fitsWidth]);

  return (
    <motion.div
      className={cn('relative shrink-0 overflow-hidden', className)}
      initial={false}
      animate={size}
      transition={prefersReducedMotion === true ? { duration: 0 } : spring}
    >
      <div ref={inside} className={cn('relative', fitsWidth ? 'w-max min-w-full' : 'w-full')}>
        <AnimatePresence mode="popLayout" custom={direction} initial={false}>
          <MenuPage key={page} direction={direction}>
            {children}
          </MenuPage>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

MenuPages.displayName = 'MenuPages';

export { MenuPages };
