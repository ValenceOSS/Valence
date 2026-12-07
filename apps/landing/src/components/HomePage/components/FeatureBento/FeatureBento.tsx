import { useRef } from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { useReached } from '@ValenceUI/useReached';
import { groupVariants, revealTransition, revealVariants } from '@ValenceUI/animations/reveal';
import { FeatureHighlight } from './components/FeatureHighlight/FeatureHighlight';
import { FEATURE_HIGHLIGHTS } from './FEATURE_HIGHLIGHTS';

/**
 * What Valence does, kept short: a small label, one line about it with a quieter one beside it, and
 * three cards, each a working piece of the product on blue with its name and two lines about it.
 */
const FeatureBento = () => {
  const prefersReducedMotion = useReducedMotionConfig();
  const headingRef = useRef<HTMLDivElement>(null);
  const isHeadingReached = useReached(headingRef, { margin: '-80px' });
  const cardsRef = useRef<HTMLUListElement>(null);
  const areCardsReached = useReached(cardsRef, { margin: '-80px' });

  return (
    <section
      aria-label="What Valence does"
      className="mx-auto max-w-6xl px-5 py-24 sm:px-10 xl:max-w-7xl 2xl:max-w-[96rem]"
    >
      <motion.div
        ref={headingRef}
        initial="hidden"
        animate={isHeadingReached ? 'shown' : 'hidden'}
        variants={revealVariants(prefersReducedMotion)}
        transition={revealTransition(prefersReducedMotion, 'bouncy')}
        className="mb-14 grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16"
      >
        <div className="flex flex-col gap-5">
          <p className="flex items-center gap-2.5 text-sm font-medium text-text">
            <span aria-hidden className="size-1.5 rounded-full bg-text" />
            What it does
          </p>
          <h2 className="max-w-xl text-balance text-4xl font-semibold tracking-tight text-text lg:text-5xl">
            A server for the whole house, without the homework.
          </h2>
        </div>
        <p className="max-w-md text-pretty text-text-muted lg:justify-self-end">
          Films, shows, music and books on a server you own, with every screen in the house watching
          from it, and no subscription or anybody else&rsquo;s server in the way.
        </p>
      </motion.div>

      <motion.ul
        ref={cardsRef}
        initial="hidden"
        animate={areCardsReached ? 'shown' : 'hidden'}
        variants={groupVariants}
        className="grid gap-4 md:grid-cols-3"
      >
        {FEATURE_HIGHLIGHTS.map((highlight, at) => (
          <FeatureHighlight key={highlight.title} highlight={highlight} number={at + 1} />
        ))}
      </motion.ul>
    </section>
  );
};

FeatureBento.displayName = 'FeatureBento';

export { FeatureBento };
