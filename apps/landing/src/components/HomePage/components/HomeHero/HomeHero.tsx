import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { motion, useReducedMotionConfig } from 'motion/react';
import { ArrowRight as ArrowRightIcon } from '@keyline-icons/react';
import {
  popArrival,
  revealTransition,
  revealVariants,
  staggerVariants,
} from '@ValenceUI/animations/reveal';
import { Button } from '@ValenceUI/Button';
import { Doodle } from '@ValenceUI/Doodle';
import { Icon } from '@ValenceUI/Icon';
import { SplitButton } from '@ValenceUI/SplitButton';
import { DEMO_URL } from '@ValenceLanding/content/DEMO_URL';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';
import { detectPlatform } from '@ValenceLanding/content/downloads/detectPlatform';
import { useIsArm } from '@ValenceLanding/content/downloads/useIsArm';
import { latestRelease } from '@ValenceLanding/content/downloads/latestRelease';
import rawReleases from 'virtual:changelog';
import { ValenceBand } from '@ValenceLanding/components/HomePage/components/ValenceBand/ValenceBand';
import { HeroGround } from '@ValenceLanding/components/HeroGround/HeroGround';
import { FilmGrain } from '@ValenceLanding/components/FilmGrain/FilmGrain';
import { DownloadDesktop } from './components/DownloadDesktop/DownloadDesktop';
import { HeroSteps } from './components/HeroSteps/HeroSteps';
import { HeroWindow } from './components/HeroWindow/HeroWindow';
import { LiquidLogo } from './components/LiquidLogo/LiquidLogo';
import { CyclingWord } from './components/CyclingWord/CyclingWord';
import { HERO_STEPS } from './HERO_STEPS';
import { useStepCycle } from '@ValenceLanding/components/HomePage/useStepCycle';

const HEADLINE = 'Your films, shows, music and books, on your own server.';

const KINDS = ['films', 'shows', 'music', 'books'] as const;

const KIND_STAYS_MS = 2200;

const STEP_STAYS_MS = 6000;

const NOTE_LEAD = 0.9;

const LATEST = latestRelease(rawReleases);

const STARTS = [
  {
    id: 'install',
    label: 'Get started',
    go: (isStill: boolean) => {
      document
        .getElementById('download')
        ?.scrollIntoView({ behavior: isStill ? 'auto' : 'smooth' });
    },
  },
  {
    id: 'docs',
    label: 'Read the docs',
    go: () => {
      window.location.assign(`${DOCS_URL}/start/quick-start`);
    },
  },
  {
    id: 'demo',
    label: 'Try the demo',
    go: () => {
      window.location.assign(DEMO_URL);
    },
  },
] as const;

/**
 * The top of the home page, on grainy blue light that runs up behind the bar: a short greeting,
 * what Valence is in one large line with a note beside it saying it is open source, a quieter
 * paragraph under it, a way to start, the desktop app for this computer and every feature, then the
 * web app itself in a window with a short story in three steps under it, each putting a different
 * part of the app in the window in turn, and Valence's band running beneath. The steps move on by
 * themselves, round and round, unless the pointer is over the window, the keyboard is on a step, or
 * whoever is reading asked for stillness.
 */
const HomeHero = () => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const rise = revealVariants(prefersReducedMotion);
  const settle = revealTransition(prefersReducedMotion, 'heavy');
  const [startId, setStartId] = useState<string>(STARTS[0].id);
  const [platform] = useState(() => detectPlatform(navigator));
  const isArm = useIsArm();
  const navigate = useNavigate();
  const start = STARTS.find((one) => one.id === startId) ?? STARTS[0];
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const { active, progress, select } = useStepCycle(
    HERO_STEPS.length,
    STEP_STAYS_MS,
    !isStill && !isHovered && !isFocused,
  );

  return (
    <motion.section
      aria-label="Valence"
      variants={staggerVariants}
      initial="hidden"
      animate="shown"
      className="relative isolate"
    >
      <div className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[calc(-1*var(--site-nav,6.5rem))] -z-10 h-[calc(100svh+4rem)] overflow-hidden [mask-image:linear-gradient(to_bottom,black_78%,transparent)]"
        >
          <div className="absolute inset-0 scale-110 blur-[60px]">
            <HeroGround />
          </div>
          <FilmGrain />
        </div>

        <div className="mx-auto w-full max-w-[87rem] px-5 sm:px-10">
          <div className="flex flex-row lg:items-center px-8 pt-12">
            <div className="relative z-10 w-full">
              <div className="relative mb-5 w-fit">
                <motion.p
                  variants={rise}
                  transition={settle}
                  className="text-xs font-bold uppercase tracking-[0.22em] text-text/70"
                >
                  Meet Valence
                </motion.p>

                <span
                  aria-hidden
                  className="pointer-events-none absolute left-full top-1/2 ms-3 hidden -translate-y-1/2 items-center gap-2 drop-shadow-[var(--shadow-legible)] sm:flex"
                >
                  <Doodle
                    of="arrowCurl"
                    delay={NOTE_LEAD + 0.4}
                    className="h-7 w-16 -scale-x-100 text-text/70"
                  />
                  <motion.span
                    className="block translate-y-1.5 -rotate-3 whitespace-nowrap font-hand text-2xl leading-none text-text/85"
                    {...popArrival(NOTE_LEAD, isStill)}
                  >
                    Open Sourced (MIT), always will be
                  </motion.span>
                </span>
              </div>

              <motion.h1
                variants={rise}
                transition={settle}
                className="text-balance text-[clamp(2.5rem,4.4vw,4.25rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-text"
              >
                <span className="sr-only">{HEADLINE}</span>
                <span aria-hidden className="sm:whitespace-nowrap">
                  Your <CyclingWord words={KINDS} staysMs={KIND_STAYS_MS} isStill={isStill} />
                  <br />
                  on your own server.
                </span>
              </motion.h1>

              <motion.p
                variants={rise}
                transition={settle}
                className="mt-6 max-w-[34rem] text-pretty text-lg leading-relaxed text-text/75"
              >
                A self-hosted streaming platform for the whole house. Films, shows, music, books and
                live TV on a server you own, with every screen you watch on.
              </motion.p>

              <motion.div variants={rise} transition={settle} className="mt-10 flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <SplitButton
                    tone="confirm"
                    shape="parted"
                    size="lg"
                    choiceLabel="Other ways to start"
                    choiceName="Start by"
                    options={STARTS.map(({ id, label }) => ({ id, label }))}
                    selectedId={start.id}
                    onSelect={(id) => {
                      setStartId(id);
                    }}
                    onClick={() => {
                      start.go(isStill);
                    }}
                  >
                    {start.label}
                  </SplitButton>
                  <DownloadDesktop release={LATEST} platform={platform} isArm={isArm} />
                  <Button
                    variant="ghost"
                    size="none"
                    className="h-11 gap-2 rounded-[0.75rem] px-3 text-[0.9375rem] font-medium text-text/75 hover:bg-[var(--surface-hover)] hover:text-text"
                    onClick={() => {
                      void navigate({ to: '/features' });
                    }}
                  >
                    Every feature
                    <Icon of={ArrowRightIcon} size={16} />
                  </Button>
                </div>
              </motion.div>
            </div>

            <motion.div
              variants={rise}
              transition={settle}
              className="relative mx-auto w-full max-w-md"
            >
              <LiquidLogo className="aspect-square w-full" />
            </motion.div>
          </div>
        </div>
      </div>

      <motion.div
        variants={rise}
        transition={settle}
        onFocus={(event) => {
          if (event.target.matches(':focus-visible')) {
            setIsFocused(true);
          }
        }}
        onBlur={(event) => {
          if (
            !(
              event.relatedTarget instanceof Node &&
              event.currentTarget.contains(event.relatedTarget)
            )
          ) {
            setIsFocused(false);
          }
        }}
        className="relative z-10 mx-auto mt-16 max-w-[87rem] px-3 sm:mt-20 sm:px-10"
      >
        <div
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') {
              setIsHovered(true);
            }
          }}
          onPointerLeave={() => {
            setIsHovered(false);
          }}
        >
          <HeroWindow shots={HERO_STEPS} active={active} isStill={isStill} />
        </div>
        <HeroSteps
          steps={HERO_STEPS}
          active={active}
          progress={progress}
          isStill={isStill}
          onSelect={select}
          className="mt-4 sm:mt-6"
        />
      </motion.div>

      <ValenceBand className="mb-8 mt-10 sm:mb-9 sm:mt-12" />
    </motion.section>
  );
};

HomeHero.displayName = 'HomeHero';

export { HomeHero };
