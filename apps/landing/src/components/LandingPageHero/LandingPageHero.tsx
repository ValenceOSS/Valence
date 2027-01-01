import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { staggerVariants } from "@ValenceLabs/core/animations/staggerVariants";
import { cn } from "@ValenceLabs/core/functions/cn";
import { DitherGradient } from "@ValenceLabs/core/components/DitherGradient/DitherGradient";
import { DITHER_STOPS } from "@ValenceLabs/core/components/DitherGradient/DITHER_STOPS";
import { ON_DARK } from "@ValenceLabs/screens/site/ON_DARK";
import type { LandingPageHeroProps } from "@ValenceLanding/components/LandingPageHero/LandingPageHero.types";

const HERO_STOPS = DITHER_STOPS.toReversed();

/**
 * The top a page of getvalence.app opens on, set like the home page's: the same card of slowly
 * drifting dithered blues behind the bar, a small line above the page's name, the name itself, centred like the home page's when there is no picture beside it, with the words
 * that matter most in the accent blue, a line or two about the page, what to do next, and a picture
 * beside it all on a wide screen. Its parts arrive one after another.
 *
 * @param eyebrow - The small line above the name.
 * @param lead - The name, or the part of it before the words that matter most.
 * @param accent - The words that matter most, set in the accent blue.
 * @param trail - The part of the name after them.
 * @param description - A line or two about the page.
 * @param actions - What to do next, set under the words.
 * @param aside - A picture set beside the words on a wide screen.
 */
const LandingPageHero = ({
  eyebrow,
  lead,
  accent,
  trail,
  description,
  actions,
  aside,
}: LandingPageHeroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const arrives = {
    variants: revealVariants(prefersReducedMotion),
    transition: revealTransition(prefersReducedMotion, "heavy"),
  };

  return (
    <section className={cn(ON_DARK, "relative isolate overflow-hidden bg-[var(--home-card)]")}>
      <DitherGradient
        isShown
        isFromTop
        isFrozen={prefersReducedMotion === true}
        stops={HERO_STOPS}
        className="absolute inset-0 -z-10"
      />

      <motion.div
        variants={staggerVariants}
        initial="hidden"
        animate="shown"
        className={cn(
          "grid w-full items-center gap-12 px-6 pb-14 pt-[clamp(9.5rem,11vw,11rem)] sm:px-8 sm:pb-20",
          aside === undefined ? "" : "lg:grid-cols-[1.1fr_1fr]",
        )}
      >
        <div
          className={cn(
            "flex flex-col gap-5",
            aside === undefined ? "items-center text-center" : "items-start",
          )}
        >
          {eyebrow === undefined ? null : (
            <motion.p
              {...arrives}
              className="text-xs font-bold uppercase tracking-[0.22em] text-text/70"
            >
              {eyebrow}
            </motion.p>
          )}

          <motion.h1
            {...arrives}
            className="max-w-[20ch] text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text"
          >
            {lead}
            {accent === undefined ? null : (
              <>
                {" "}
                <span className="text-text/60">{accent}</span>
              </>
            )}
            {trail === undefined ? null : <> {trail}</>}
          </motion.h1>

          {description === undefined ? null : (
            <motion.div
              {...arrives}
              className="max-w-[38rem] text-balance text-lg sm:text-pretty leading-relaxed text-text/75"
            >
              {description}
            </motion.div>
          )}

          {actions === undefined ? null : (
            <motion.div
              {...arrives}
              className={cn(
                "flex flex-wrap gap-3 pt-3",
                aside === undefined ? "justify-center" : "",
              )}
            >
              {actions}
            </motion.div>
          )}
        </div>

        {aside === undefined ? null : (
          <motion.div {...arrives} className="hidden lg:block">
            {aside}
          </motion.div>
        )}
      </motion.div>
    </section>
  );
};

LandingPageHero.displayName = "LandingPageHero";

export { LandingPageHero };
