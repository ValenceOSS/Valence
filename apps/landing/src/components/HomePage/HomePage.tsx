import { useEffect, useState } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { DesktopShot } from '@ValenceLanding/components/HomePage/components/DesktopShot/DesktopShot';
import { HomeFooter } from '@ValenceLanding/components/HomePage/components/HomeFooter/HomeFooter';
import { HomeNav } from '@ValenceLanding/components/HomePage/components/HomeNav/HomeNav';
import { HomeGetStarted } from '@ValenceLanding/components/HomePage/components/HomeGetStarted/HomeGetStarted';
import { HomePhones } from '@ValenceLanding/components/HomePage/components/HomePhones/HomePhones';
import { HomeHighlights } from '@ValenceLanding/components/HomePage/components/HomeHighlights/HomeHighlights';
import { HomeIntro } from '@ValenceLanding/components/HomePage/components/HomeIntro/HomeIntro';
import { DotField } from '@ValenceLanding/components/HomePage/components/DotField/DotField';
import { DitherGradient } from '@ValenceLanding/components/HomePage/components/DitherGradient/DitherGradient';
import { shapeOf } from '@ValenceLanding/components/HomePage/shapeOf';
import { useHasOpened } from '@ValenceLanding/components/LandingSplash/useHasOpened';

const CARD = 'border-solid border-border bg-[var(--home-card)]';

const WIDE = '(min-width: 1024px)';

const GAP = '12px';

const SPLIT = { type: 'spring', duration: 0.7, bounce: 0, delay: 0.45 } as const;

const SETTLED = { duration: 0 } as const;

/**
 * getvalence.app itself: a bar cut as a card across the top, then two cards filling the rest of the
 * window: the narrower on the left saying what
 * Valence is and how to start under a field of fine dots, the wider a slowly drifting dithered gradient of Valence's blues that
 * fades in as the two part, with the Mac app rising into place over it and running off the card's
 * right edge, or one above the other on a narrow screen. They open as one solid card, and once the
 * splash has gone and the frame round the window has nearly eased in, a seam opens between them and
 * its corners round off, so the one card becomes two. The same gap then sits between them and round
 * them, inside the frame, and the space at the top grows with the frame as it eases in, so that gap
 * never changes. Whoever asked for stillness sees the two cards from the start. Three cards cut
 * the same way follow, each one thing Valence does, the first exactly as wide as the narrower card
 * above so the seams line up, the phone app on two cards, one card asking whether the reader is ready, and
 * the footer cut the same way closes it.
 */
const HomePage = () => {
  const isStill = useReducedMotionConfig() === true;
  const hasOpened = useHasOpened();
  const isSplit = isStill || hasOpened;
  const [isWide, setIsWide] = useState(() => window.matchMedia(WIDE).matches);
  const [hasSplit, setHasSplit] = useState(isStill);
  const transition = hasSplit ? SETTLED : SPLIT;

  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const follow = () => {
      setIsWide(query.matches);
    };

    query.addEventListener('change', follow);

    return () => {
      query.removeEventListener('change', follow);
    };
  }, []);

  return (
    <>
      <div className="flex flex-col gap-3 bg-[var(--home-back)] px-3 pb-3 pt-[calc(var(--page-frame,0px)+0.75rem)] motion-safe:transition-[padding,height] motion-safe:duration-[500ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)] lg:h-[calc(100dvh-var(--page-frame,0px))]">
        <HomeNav isShown={isSplit} />
        <motion.div
          initial={isStill ? false : { gap: '0px' }}
          animate={{ gap: isSplit ? GAP : '0px' }}
          transition={transition}
          onAnimationComplete={() => {
            if (isSplit) {
              setHasSplit(true);
            }
          }}
          className="grid min-h-0 flex-1 lg:grid-cols-3"
        >
          <motion.div
            initial={isStill ? false : shapeOf(true, isWide, false)}
            animate={shapeOf(true, isWide, isSplit)}
            transition={transition}
            className={`${CARD} relative min-h-[28rem] overflow-hidden`}
          >
            <DotField isShown={isSplit} className="absolute inset-0" />
            <div className="relative h-full">
              <HomeIntro isShown={isSplit} />
            </div>
          </motion.div>
          <motion.div
            initial={isStill ? false : shapeOf(false, isWide, false)}
            animate={shapeOf(false, isWide, isSplit)}
            transition={transition}
            className={`${CARD} relative min-h-[22rem] overflow-hidden lg:col-span-2`}
          >
            <DitherGradient isShown={isSplit} className="absolute inset-0" />
            <div className="relative flex h-full items-center py-10 pl-[16%]">
              <DesktopShot isShown={isSplit} className="w-[118%] max-w-none shrink-0" />
            </div>
          </motion.div>
        </motion.div>
      </div>
      <HomeHighlights />
      <HomePhones />
      <HomeGetStarted />
      <HomeFooter />
    </>
  );
};

HomePage.displayName = 'HomePage';

export { HomePage };
