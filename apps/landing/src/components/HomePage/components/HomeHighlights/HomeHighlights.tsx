import { useRef } from 'react';
import { motion } from 'motion/react';
import { RevealItem } from '@ValenceUI/RevealItem';
import { groupVariants } from '@ValenceUI/animations/reveal';
import { useReached } from '@ValenceUI/useReached';
import { DotField } from '@ValenceLanding/components/HomePage/components/DotField/DotField';
import { FEATURE_HIGHLIGHTS } from '@ValenceLanding/components/HomePage/components/FeatureBento/FEATURE_HIGHLIGHTS';
import { PartyVisual } from '@ValenceLanding/components/HomePage/components/FeatureBento/components/FeatureHighlight/components/PartyVisual/PartyVisual';
import { ScreensVisual } from '@ValenceLanding/components/HomePage/components/FeatureBento/components/FeatureHighlight/components/ScreensVisual/ScreensVisual';
import { ServerVisual } from '@ValenceLanding/components/HomePage/components/FeatureBento/components/FeatureHighlight/components/ServerVisual/ServerVisual';

const VISUALS = {
  screens: <ScreensVisual />,
  party: <PartyVisual />,
  server: <ServerVisual />,
} as const;

/**
 * Three things Valence does, on three cards cut like the two above them: each shows Valence's own
 * components at work over a faint field of fine dots, and names the thing with a line
 * about it at the foot. They rise in one after another as they come into view.
 */
const HomeHighlights = () => {
  const listRef = useRef<HTMLUListElement>(null);
  const isReached = useReached(listRef, { margin: '-80px' });

  return (
    <motion.ul
      ref={listRef}
      aria-label="What Valence does"
      initial="hidden"
      animate={isReached ? 'shown' : 'hidden'}
      variants={groupVariants}
      className="grid gap-3 bg-[var(--home-back)] px-3 pb-3 md:grid-cols-3"
    >
      {FEATURE_HIGHLIGHTS.map((highlight, at) => (
        <RevealItem
          key={highlight.title}
          index={at}
          className="flex list-none flex-col overflow-hidden rounded-2xl border border-border bg-[var(--home-card)]"
        >
          <div className="relative isolate flex h-80 items-center justify-center px-6 pt-8">
            <DotField isShown className="absolute inset-0 -z-10 opacity-50" />
            {VISUALS[highlight.visual]}
          </div>
          <div className="flex flex-col gap-2 px-7 pb-7 sm:px-8 sm:pb-8">
            <h3 className="text-lg font-semibold tracking-[-0.01em] text-text">
              {highlight.title}
            </h3>
            <p className="max-w-[28rem] text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
              {highlight.detail}
            </p>
          </div>
        </RevealItem>
      ))}
    </motion.ul>
  );
};

HomeHighlights.displayName = 'HomeHighlights';

export { HomeHighlights };
