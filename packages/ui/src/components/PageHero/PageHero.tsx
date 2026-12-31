import { motion, useReducedMotionConfig } from "motion/react";
import { revealTransition, revealVariants, staggerVariants } from "@ValenceUI/animations/reveal";
import { cn } from "@ValenceUI/cn";
import { FilmGrain } from "@ValenceUI/FilmGrain";
import { TideGround } from "@ValenceUI/TideGround";
import type { PageHeroProps } from "@ValenceUI/PageHero.types";

/**
 * The card every page but the home page opens on: the same slow folding blue light as the home
 * page's, grained, with a small line above the page's name, the name itself with the words that
 * matter most in the accent blue, a line or two about the page, and room
 * for what to do next and a picture beside it all. Its parts arrive one after another.
 *
 * @param eyebrow - The small line above the name.
 * @param lead - The name, or the part of it before the words that matter most.
 * @param accent - The words that matter most, in the accent blue.
 * @param trail - The part of the name after them.
 * @param description - A line or two about the page.
 * @param actions - What to do next, set under the words.
 * @param aside - A picture set beside the words on a wide screen.
 * @param ground - What the card is painted with, where a site has its own rather than the blue light.
 * @param isFlat - Whether the name is set smaller and heavier, with the small line above it in the
 *   same face rather than a typewriter's.
 */
const PageHero = ({
  eyebrow,
  lead,
  accent,
  trail,
  description,
  actions,
  aside,
  ground,
  isFlat = false,
}: PageHeroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const arrives = {
    variants: revealVariants(prefersReducedMotion),
    transition: revealTransition(prefersReducedMotion, "bouncy"),
  };

  return (
    <section className="px-2 pt-2 sm:px-3 sm:pt-3">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-surface sm:rounded-[2.5rem]">
        {ground ?? (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <TideGround />
            <FilmGrain />
          </div>
        )}

        <motion.div
          variants={staggerVariants}
          initial="hidden"
          animate="shown"
          className={cn(
            "mx-auto grid max-w-6xl items-center gap-12 px-6 pt-[var(--page-hero-top,8rem)] sm:px-10 sm:pt-[var(--page-hero-top-wide,10rem)] xl:max-w-7xl",
            isFlat ? "pb-10 sm:pb-12" : "pb-16 sm:pb-20",
            aside === undefined ? "" : "lg:grid-cols-[1.1fr_1fr]",
          )}
        >
          <div className={cn("flex flex-col items-start", isFlat ? "gap-4" : "gap-5")}>
            {eyebrow === undefined ? null : (
              <motion.p
                {...arrives}
                className={cn(
                  "text-xs uppercase text-text/70",
                  isFlat ? "font-bold tracking-[0.22em]" : "font-mono tracking-[0.2em]",
                )}
              >
                {eyebrow}
              </motion.p>
            )}

            <motion.h1
              {...arrives}
              className={cn(
                "max-w-[20ch] text-balance leading-[1.04] text-text",
                isFlat
                  ? "text-[clamp(2.25rem,4.5vw,3.75rem)] font-[800] tracking-[-0.04em]"
                  : "text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold tracking-[-0.04em]",
              )}
            >
              {lead}
              {accent === undefined ? null : (
                <>
                  {" "}
                  <span className="text-accent">{accent}</span>
                </>
              )}
              {trail === undefined ? null : <> {trail}</>}
            </motion.h1>

            {description === undefined ? null : (
              <motion.div
                {...arrives}
                className={cn(
                  "text-balance text-text/75",
                  isFlat ? "max-w-2xl text-base sm:text-lg" : "max-w-xl text-lg sm:text-xl",
                )}
              >
                {description}
              </motion.div>
            )}

            {actions === undefined ? null : (
              <motion.div
                {...arrives}
                className={cn("flex flex-wrap gap-3", isFlat ? "pt-1" : "pt-3")}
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
      </div>
    </section>
  );
};

PageHero.displayName = "PageHero";

export { PageHero };
