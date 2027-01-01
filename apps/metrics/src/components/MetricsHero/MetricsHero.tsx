"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { HeroWords } from "@ValenceMetrics/components/HeroWords/HeroWords";
import { MetricsPlaces } from "@ValenceMetrics/components/MetricsPlaces/MetricsPlaces";
import type { MetricsHeroProps } from "@ValenceMetrics/components/MetricsHero/MetricsHero.types";

const HERO_STOPS = DITHER_STOPS.toReversed();

const RESIZE = { duration: 0.42, ease: [0.32, 0.72, 0, 1] } as const;

/**
 * The top every page of the statistics site opens on, set like getvalence.app's: a card of slowly
 * drifting dithered blues carrying the site's own pages over the words of the one that is open. It
 * stays as the pages change beneath it, so moving between them swaps only the words, while the card
 * eases to their height.
 *
 * @param place - The page whose words to show.
 * @param onLeave - Told which page is on its way in, as soon as it is chosen.
 */
const MetricsHero = ({ place, onLeave }: MetricsHeroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const [isShown, setIsShown] = useState(false);
  const room = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const height = useRef<number | null>(null);

  useEffect(() => {
    setIsShown(true);
  }, []);

  useEffect(() => {
    const el = room.current;

    if (el === null) {
      return undefined;
    }

    const watcher = new ResizeObserver(() => {
      height.current = el.offsetHeight;
    });
    watcher.observe(el);

    return () => {
      watcher.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const el = room.current;
    const from = height.current;
    const to = words.current?.offsetHeight;

    if (el === null || from === null || to === undefined || prefersReducedMotion === true) {
      return undefined;
    }

    const easing = animate(
      el,
      { height: [from, to] },
      {
        ...RESIZE,
        onComplete: () => {
          el.style.height = "";
        },
      },
    );

    return () => {
      easing.stop();
      el.style.height = "";
    };
  }, [place, prefersReducedMotion]);

  return (
    <section className="relative isolate overflow-hidden bg-[var(--home-card)] [--color-text:var(--color-on-scrim)] [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_75%,transparent)]">
      <DitherGradient
        isShown={isShown}
        isFromTop
        isFrozen={prefersReducedMotion === true}
        stops={HERO_STOPS}
        className="absolute inset-0 -z-10"
      />

      <div className="flex flex-col items-center gap-5 px-6 pb-12 pt-24 text-center sm:px-8 sm:pb-20 sm:pt-[clamp(7.5rem,9vw,9rem)]">
        <motion.div
          variants={revealVariants(prefersReducedMotion)}
          transition={revealTransition(prefersReducedMotion, "heavy")}
          initial="hidden"
          animate="shown"
        >
          <MetricsPlaces place={place} onLeave={onLeave} />
        </motion.div>

        <div ref={room} className="grid w-full items-start justify-items-center">
          <AnimatePresence>
            <motion.div
              key={place}
              ref={words}
              variants={staggerVariants}
              initial="hidden"
              animate="shown"
              exit={{ opacity: 0, transition: { duration: 0.14, ease: "easeOut" } }}
              className="flex flex-col items-center gap-5 [grid-area:1/1]"
            >
              <HeroWords place={place} onLeave={onLeave} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

MetricsHero.displayName = "MetricsHero";

export { MetricsHero };
