import { motion, useReducedMotionConfig } from 'motion/react';
import { revealTransition, revealVariants, staggerVariants } from '@ValenceUI/animations/reveal';
import { cn } from '@ValenceUI/cn';
import { HeroBackdrop } from '@ValenceLanding/components/HeroBackdrop/HeroBackdrop';
import type { LandingPageHeroProps } from './LandingPageHero.types';

/**
 * The top a page of getvalence.app opens on, set like the home page's: the same soft blue light
 * running up behind the bar, a small line above the page's name, the name itself with the words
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
    transition: revealTransition(prefersReducedMotion, 'heavy'),
  };

  return (
    <section className="relative isolate">
      <HeroBackdrop className="h-[calc(var(--site-nav,6.5rem)+34rem)]" />

      <motion.div
        variants={staggerVariants}
        initial="hidden"
        animate="shown"
        className={cn(
          'mx-auto grid w-full max-w-[87rem] items-center gap-12 px-5 pb-16 pt-[max(3rem,8svh)] sm:px-10 sm:pb-20',
          aside === undefined ? '' : 'lg:grid-cols-[1.1fr_1fr]',
        )}
      >
        <div className="flex flex-col items-start gap-5">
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
                {' '}
                <span className="text-accent">{accent}</span>
              </>
            )}
            {trail === undefined ? null : <> {trail}</>}
          </motion.h1>

          {description === undefined ? null : (
            <motion.div
              {...arrives}
              className="max-w-[38rem] text-pretty text-lg leading-relaxed text-text/75"
            >
              {description}
            </motion.div>
          )}

          {actions === undefined ? null : (
            <motion.div {...arrives} className="flex flex-wrap gap-3 pt-3">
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

LandingPageHero.displayName = 'LandingPageHero';

export { LandingPageHero };
