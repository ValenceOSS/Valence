"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition, revealVariants, staggerVariants } from "@ValenceUI/animations/reveal";
import { DitherGradient } from "@ValenceUI/DitherGradient";
import { DITHER_STOPS } from "@ValenceUI/DitherGradient/DITHER_STOPS";
import { MetricsPlaces } from "@ValenceMetrics/components/MetricsPlaces/MetricsPlaces";
import type { MetricsHeroProps } from "@ValenceMetrics/components/MetricsHero/MetricsHero.types";

const HERO_STOPS = DITHER_STOPS.toReversed();

/**
 * The top a page of the statistics site opens on, set like getvalence.app's: a card of slowly
 * drifting dithered blues carrying the statistics site's own pages, the page's name, a line or two about it and where to go next,
 * centred and arriving one after another.
 *
 * @param title - The page's name.
 * @param description - A line or two about the page.
 * @param actions - Where to go next, set under the words.
 */
const MetricsHero = ({ title, description, actions }: MetricsHeroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const [isShown, setIsShown] = useState(false);
  const arrives = {
    variants: revealVariants(prefersReducedMotion),
    transition: revealTransition(prefersReducedMotion, "heavy"),
  };

  useEffect(() => {
    setIsShown(true);
  }, []);

  return (
    <section className="relative isolate overflow-hidden bg-[var(--home-card)] [--color-text:var(--color-on-scrim)] [--color-text-muted:color-mix(in_oklab,var(--color-on-scrim)_75%,transparent)]">
      <DitherGradient
        isShown={isShown}
        isFromTop
        stops={HERO_STOPS}
        className="absolute inset-0 -z-10"
      />

      <motion.div
        variants={staggerVariants}
        initial="hidden"
        animate="shown"
        className="flex flex-col items-center gap-5 px-6 pb-14 pt-[clamp(7.5rem,9vw,9rem)] text-center sm:px-8 sm:pb-20"
      >
        <motion.div {...arrives}>
          <MetricsPlaces />
        </motion.div>

        <motion.h1
          {...arrives}
          className="max-w-[20ch] text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text"
        >
          {title}
        </motion.h1>

        <motion.div
          {...arrives}
          className="max-w-[40rem] text-pretty text-lg leading-relaxed text-text-muted"
        >
          {description}
        </motion.div>

        {actions === undefined ? null : (
          <motion.div
            {...arrives}
            className="flex flex-wrap justify-center gap-x-5 gap-y-1 pt-2 text-sm"
          >
            {actions}
          </motion.div>
        )}
      </motion.div>
    </section>
  );
};

MetricsHero.displayName = "MetricsHero";

export { MetricsHero };
