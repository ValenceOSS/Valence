import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react';
import { Button } from '@ValenceUI/Button';
import { cn } from '@ValenceUI/cn';
import { FeatureBar } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureBar/FeatureBar';
import { FeatureMock } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureMock/FeatureMock';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';

const COUNT = HOME_FEATURES.length;

const TITLE = 'Everything you own, in one place';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const HEADING =
  'text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl';

/**
 * What Valence does, in a grey section that holds still while the page scrolls through it: the kinds
 * of thing it does down the left and a still Valence window for the lit one on the right, which
 * changes as the page scrolls on, with a bar filling under the lit kind. Pressing a kind scrolls to
 * it. On a narrow screen each kind is simply followed by its window.
 */
const HomeFeatures = () => {
  const trackRef = useRef<HTMLDivElement>(null);
  const isReduced = useReducedMotion() === true;
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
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
  const lift = isReduced ? 0 : 16;

  return (
    <section aria-label={TITLE} className="relative bg-[var(--home-features)]">
      <div className="flex flex-col gap-10 p-6 sm:p-8 lg:hidden">
        <h2 className={HEADING}>{TITLE}</h2>
        {HOME_FEATURES.map((feature) => (
          <div key={feature.id} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-medium tracking-[-0.01em] text-text">{feature.title}</h3>
              <p className="text-pretty text-[0.9375rem] leading-relaxed text-text-muted">
                {feature.description}
              </p>
            </div>
            <FeatureMock feature={feature} />
          </div>
        ))}
      </div>

      <div ref={trackRef} className="hidden h-[450vh] lg:block">
        <div className="sticky top-0 grid h-svh grid-cols-[minmax(0,24rem)_minmax(0,1fr)] items-center gap-16 p-8 pt-[7rem]">
          <div className="flex flex-col gap-8">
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

          <div className="grid">
            <AnimatePresence initial={false}>
              {chosen === undefined ? null : (
                <motion.div
                  key={chosen.id}
                  initial={{ opacity: 0, y: lift }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -lift }}
                  transition={{ duration: isReduced ? 0 : 0.3, ease: EASE_OUT }}
                  className="col-start-1 row-start-1"
                >
                  <FeatureMock feature={chosen} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};

HomeFeatures.displayName = 'HomeFeatures';

export { HomeFeatures };
