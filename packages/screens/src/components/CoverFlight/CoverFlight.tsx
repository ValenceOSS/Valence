import { useEffect } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { liquidSpring } from '@ValenceLabs/core/animations/liquidSpring';
import { endCoverFlight, readCoverFlight, useCoverFlight } from '@ValenceScreens/music/coverFlight';

const GIVE_UP_AFTER_MS = 400;

/**
 * The cover flying from the card pressed to the page it opens, drawn above the pages as they
 * change: to the middle of the page while it is read, then on into its place once it is drawn. A
 * flight with nowhere left to go ends where it is, as does one the page is scrolled under, so the
 * cover never rides the scroll; somebody who has asked for less movement sees it simply arrive.
 */
const CoverFlight = () => {
  const flight = useCoverFlight();
  const prefersReducedMotion = useReducedMotionConfig() === true;
  const id = flight?.id ?? null;
  const isAdrift = flight !== null && flight.to === null;

  useEffect(() => {
    if (id !== null && prefersReducedMotion) {
      endCoverFlight(id);
    }
  }, [id, prefersReducedMotion]);

  useEffect(() => {
    if (id === null) {
      return undefined;
    }

    const land = () => {
      endCoverFlight(id);
    };

    window.addEventListener('wheel', land, { passive: true });
    window.addEventListener('touchmove', land, { passive: true });

    return () => {
      window.removeEventListener('wheel', land);
      window.removeEventListener('touchmove', land);
    };
  }, [id]);

  useEffect(() => {
    if (id === null || !isAdrift) {
      return undefined;
    }

    const giveUp = setTimeout(() => {
      endCoverFlight(id);
    }, GIVE_UP_AFTER_MS);

    return () => {
      clearTimeout(giveUp);
    };
  }, [id, isAdrift]);

  if (flight === null || prefersReducedMotion) {
    return null;
  }

  const to = flight.to ?? flight.from;

  return (
    <motion.div
      key={flight.id}
      aria-hidden
      className="pointer-events-none fixed start-0 top-0 z-40"
      initial={flight.from}
      animate={to}
      transition={liquidSpring}
      onAnimationComplete={() => {
        if (readCoverFlight()?.isLanding === true) {
          endCoverFlight(flight.id);
        }
      }}
    >
      {flight.cover}
    </motion.div>
  );
};

CoverFlight.displayName = 'CoverFlight';

export { CoverFlight };
