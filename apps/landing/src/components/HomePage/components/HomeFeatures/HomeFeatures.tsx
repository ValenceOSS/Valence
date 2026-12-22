import { useRef, useState } from 'react';
import { useInView, useMotionValueEvent, useReducedMotion, useScroll } from 'motion/react';
import { useMatchesMedia } from '@ValenceUI/useMatchesMedia';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { ON_GREY } from '@ValenceLanding/tokens/ON_GREY';
import { FeatureBar } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureBar/FeatureBar';
import { FeatureStage } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FeatureStage';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';

const COUNT = HOME_FEATURES.length;

const TITLE = 'Everything you own, in one place';

const HEADING =
  'text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl';

/**
 * What Valence does, in a grey section: the kinds of thing it does down the left, a list that follows
 * the page down the section and rests at its foot, and one Valence window on the right, following the page the same
 * way, both held in the middle of the screen and the window never taller than it, showing the lit kind, which changes as the page scrolls on, with a bar filling under it. Pressing a kind scrolls to
 * it. On a narrow screen each kind is simply followed by a picture of its window. The app itself runs in
 * the window only on a wide screen with a mouse or trackpad, and only once the page has come near it:
 * a phone or tablet is shown pictures throughout, and never fetches the app at all.
 */
const HomeFeatures = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion() === true;
  const isWide = useMatchesMedia('(min-width: 64rem)');
  const hasPointer = useMatchesMedia('(pointer: fine)');
  const isNear = useInView(trackRef, { once: true, margin: '100% 0px' });
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });
  const [atIndex, setAtIndex] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (at) => {
    setAtIndex(Math.min(COUNT - 1, Math.max(0, Math.floor(at * COUNT))));
  });

  const scrollToFeature = (index: number) => {
    const track = trackRef.current;
    if (track === null) {
      return;
    }
    const top = track.getBoundingClientRect().top + window.scrollY;
    const travel = track.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: top + ((index + 0.5) / COUNT) * travel,
      behavior: isReduced ? 'auto' : 'smooth',
    });
  };

  const chosen = HOME_FEATURES[atIndex];

  return (
    <section aria-label={TITLE} className="relative bg-[var(--home-features)]">
      <div className="flex flex-col gap-10 p-6 sm:p-8 lg:hidden">
        <h2 className={cn(ON_GREY, HEADING)}>{TITLE}</h2>
        {HOME_FEATURES.map((feature) => (
          <div key={feature.id} className="flex flex-col gap-4">
            <div className={cn(ON_GREY, 'flex flex-col gap-2')}>
              <h3 className="text-xl font-medium tracking-[-0.01em] text-text">{feature.title}</h3>
              <p className="text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
                {feature.description}
              </p>
            </div>
            {isWide ? null : <FeatureStage shown={feature} isAlone />}
          </div>
        ))}
      </div>

      <div
        ref={trackRef}
        className="hidden grid-cols-[minmax(0,24rem)_minmax(0,1fr)] gap-16 p-8 lg:grid"
      >
        <div
          className={cn(
            ON_GREY,
            'sticky top-[var(--site-nav)] flex min-h-[calc(100svh-var(--site-nav))] flex-col justify-center gap-8 self-start py-8',
          )}
        >
          <h2 className={HEADING}>{TITLE}</h2>
          <ul className="flex flex-col gap-1 [--surface-active:transparent] [--surface-hover:transparent]">
            {HOME_FEATURES.map((feature, index) => {
              const isChosen = index === atIndex;

              return (
                <li key={feature.id} className="flex flex-col">
                  <Button
                    variant="subtle"
                    size="lg"
                    hasTooltip={false}
                    {...(isChosen ? { 'aria-current': true } : {})}
                    className={cn(
                      '-mx-3.5 w-fit text-xl font-medium tracking-[-0.01em] hover:text-text',
                      isChosen ? 'text-text' : 'text-text-muted',
                    )}
                    onClick={() => {
                      scrollToFeature(index);
                    }}
                  >
                    {feature.title}
                  </Button>
                  <div
                    className={cn(
                      'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                      isChosen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
                        {feature.description}
                      </p>
                      <FeatureBar progress={scrollYProgress} index={index} count={COUNT} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="h-[420vh]">
          <div className="sticky top-[var(--site-nav)] flex h-[calc(100svh-var(--site-nav))] flex-col justify-center py-8">
            {chosen === undefined || !isWide || !isNear ? null : (
              <div className="mx-auto w-full max-w-[calc((100svh-var(--site-nav)-4rem)*1.6)]">
                <FeatureStage shown={chosen} isRunning={hasPointer} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

HomeFeatures.displayName = 'HomeFeatures';

export { HomeFeatures };
