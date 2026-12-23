import { Icon } from '@ValenceUI/Icon';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { titleLogoUrl } from '@ValenceClient/library/titleLogoUrl';
import { TitleLogo } from '@ValenceScreens/components/TitleLogo/TitleLogo';
import { Info as InfoIcon } from '@keyline-icons/react';
import { Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotionConfig,
  useTransform,
} from 'motion/react';
import { Button } from '@ValenceUI/Button';
import { revealVariants, revealTransition, staggerVariants } from '@ValenceUI/animations/reveal';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { cn } from '@ValenceUI/cn';
import { useQuery } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { showIdOf } from '@ValenceClient/library/showIdOf';
import { firstEpisodeOf } from '@ValenceClient/library/firstEpisodeOf';
import { MediaPreview } from '@ValenceScreens/components/MediaPreview/MediaPreview';
import { MediaFacts } from '@ValenceScreens/components/MediaFacts/MediaFacts';
import { PageDots } from '@ValenceUI/PageDots';
import { useIsPageCovered } from '@ValenceUI/useIsPageCovered';
import { useIsPageCovered as useIsPageCoveredByLabs } from '@ValenceLabs/core/functions/useIsPageCovered';
import type { HeroProps } from './Hero.types';
import { say } from '@ValenceI18n/say';
import { PlayWithRestart } from '@ValenceScreens/components/PlayWithRestart/PlayWithRestart';
import { glassOnArtwork } from '@ValenceScreens/components/PlayWithRestart/glassOnArtwork';
import { PLAY_FACE } from '@ValenceUI/tokens/PLAY_FACE';
import { WatchedBar } from '@ValenceUI/WatchedBar';
import { usePageScroll } from '@ValenceUI/usePageScroll';

const ROTATE_AFTER_MILLISECONDS = 28_000;

const PREVIEW_SETTLE_MILLISECONDS = 2500;

const SYNOPSIS_FOLDED = { opacity: 0, height: 0, marginTop: '-0.75rem' } as const;

const SETTLES_TO = 0.92;

const FADES_TO = 0.08;

const DRIFTS_BY = -40;

const UNMEASURED_DEPTH = 600;

const LOGO_BOX = [
  'max-h-[calc(22*var(--app-svh,1svh))] w-auto max-w-[min(76vw,36rem)] object-contain object-left',
  'drop-shadow-[var(--shadow-legible)]',
].join(' ');

/**
 * The screen a library opens with: one thing in a card beneath the bar, its own artwork behind it,
 * playing a preview once it has settled. Rotates through a handful of items rather than showing one,
 * and hands out the colours it is showing so the whole page can be lit by them.
 *
 * Where it stays behind, it holds its place as the page is scrolled and the rows ride up over it,
 * and recedes as they cover it: fading, settling back a little, and drifting up more slowly than
 * the page — so it reads as further away rather than as something being scrolled off the top.
 *
 * How far it has receded is measured against the page's own scroll and the card's height, not
 * against the card's position. A card held in place by the page reports a position that moves with
 * the scroll, so measuring from it would read as never having moved at all. That needs whatever follows it to be opaque, which is why it
 * is asked for rather than assumed: a page whose next thing is transparent would scroll its text
 * straight across the picture.
 *
 * An episode standing for its programme is featured as the programme: its picture and its
 * summary rather than the episode's, and a clip from its first episode, since the episode is only
 * whichever one happened to be picked and a clip from late in a programme can give it away.
 *
 * @param items - What it may feature.
 * @param onPlay - Told to start something, and where from.
 * @param onInspect - Told to open the page about something.
 * @param onPalette - Told the colours on screen, so the page can be lit by them.
 * @param onFeatureChange - Told which item is showing now.
 * @param resumeFor - Where this viewer left each item, for the button that offers to carry on.
 * @param rotateAfterMilliseconds - How long each item holds the screen.
 * @param fills - Whether it fills what it is put in, edge to edge, rather than standing as a card.
 *   A page holding nothing but this has no page for a card to sit on.
 * @param staysBehind - Whether it holds still while the page scrolls up over it.
 */
const Hero = ({
  items,
  onPlay,
  onInspect,
  onPalette,
  onFeatureChange,
  resumeFor,
  rotateAfterMilliseconds = ROTATE_AFTER_MILLISECONDS,
  fills = false,
  staysBehind = false,
}: HeroProps) => {
  const [index, setIndex] = useState(0);
  const turn = useMotionValue(0);

  const [unlettered, setUnlettered] = useState<ReadonlySet<string>>(new Set());
  const [isPointedAt, setIsPointedAt] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isCoveredByLabs = useIsPageCoveredByLabs();
  const isCovered = useIsPageCovered() || isCoveredByLabs;
  const prefersReducedMotion = useReducedMotionConfig();
  const isStopped = prefersReducedMotion === true;
  const isHeld = isPointedAt || isFocused || isCovered || isStopped;

  const featured = items[index % Math.max(items.length, 1)];
  const isLettered = featured?.hasLogo === true && !unlettered.has(featured.id);

  const series = featured === undefined ? null : showIdOf(featured);
  const isShow = series !== null;
  const asked = useQuery({
    ...libraryQueries.detail(featured?.id ?? null),
    enabled: featured !== undefined && !isShow,
  });
  const askedShow = useQuery(
    libraryQueries.show(isShow ? (featured?.libraryId ?? null) : null, series),
  );

  const overview = (isShow ? askedShow.data?.overview : asked.data?.metadata.overview) ?? null;
  const shownFirst =
    askedShow.data === undefined || askedShow.data === null ? null : firstEpisodeOf(askedShow.data);
  const previewed = isShow ? shownFirst : (featured ?? null);
  const told = overview === '' ? null : overview;
  const resume = featured === undefined ? null : (resumeFor?.(featured.id) ?? null);

  const isReceding = staysBehind && !fills && prefersReducedMotion !== true;

  const cardRef = useRef<HTMLElement>(null);
  const depthRef = useRef(UNMEASURED_DEPTH);
  const { scrollY } = usePageScroll();

  const covered = useTransform(scrollY, (travelled) =>
    Math.min(Math.max(travelled / depthRef.current, 0), 1),
  );

  const scale = useTransform(covered, [0, 1], [1, SETTLES_TO]);
  const opacity = useTransform(covered, [0, 1], [1, FADES_TO]);
  const y = useTransform(covered, [0, 1], [0, DRIFTS_BY]);

  useEffect(() => {
    const card = cardRef.current;

    if (card === null || !isReceding) {
      return;
    }

    const measure = new ResizeObserver(() => {
      depthRef.current = Math.max(card.offsetHeight, 1);
    });

    measure.observe(card);

    return () => {
      measure.disconnect();
    };
  }, [isReceding]);

  useEffect(() => {
    if (featured !== undefined) {
      onFeatureChange?.(featured);
    }
  }, [featured, onFeatureChange]);

  const isRotating = items.length > 1 && rotateAfterMilliseconds > 0;

  const [isPreviewPaused, setIsPreviewPaused] = useState(false);

  const showNext = useCallback(() => {
    if (items.length > 1 && !isHeld) {
      setIndex((current) => (current + 1) % items.length);
    }
  }, [items.length, isHeld]);

  const show = useCallback(
    (next: number) => {
      turn.set(0);
      setIndex(next);
    },
    [turn],
  );

  useEffect(() => {
    turn.set(0);
  }, [index, turn]);

  useAnimationFrame((_, delta) => {
    if (!isRotating || isHeld || isPreviewPaused) {
      return;
    }

    const next = turn.get() + delta / rotateAfterMilliseconds;

    if (next < 1) {
      turn.set(next);

      return;
    }

    turn.set(0);
    showNext();
  });

  const hold = useCallback(() => {
    setIsPointedAt(true);
  }, []);

  const release = useCallback(() => {
    setIsPointedAt(false);
  }, []);

  if (featured === undefined) {
    return null;
  }

  return (
    <div
      className={cn(
        fills ? 'h-[calc(100svh-var(--valence-window-bar))]' : 'px-4 sm:px-6',
        staysBehind && !fills ? 'sticky top-[var(--nav-clearance,1rem)] z-0' : '',
      )}
    >
      <motion.section
        ref={cardRef}
        aria-label={say('screens.hero.featured')}
        onFocusCapture={(event) => {
          setIsFocused(event.target.matches(':focus-visible'));
        }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsFocused(false);
          }
        }}
        {...(isReceding ? { style: { scale, opacity, y } } : {})}
        {...(fills ? {} : { 'data-splash-lands': '' })}
        className={cn(
          'relative flex flex-col justify-end overflow-hidden',
          fills
            ? 'h-full'
            : 'h-[min(calc(74*var(--app-svh,1svh)),52rem)] min-h-[26rem] rounded-[20px] ring-1 ring-line shadow-[var(--shadow-cast)]',
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={featured.id}
            initial={{ opacity: 0, scale: prefersReducedMotion === true ? 1 : 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion === true ? 0.2 : 1.1, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <MediaPreview
              mediaId={previewed?.id ?? featured.id}
              hasClip={previewed !== null}
              backdropUrl={
                featured.hasBackdrop
                  ? artworkUrl(featured.id, 'backdrop', { isOfTitle: isShow })
                  : null
              }
              durationSeconds={previewed?.durationSeconds ?? featured.durationSeconds}
              settleMilliseconds={PREVIEW_SETTLE_MILLISECONDS}
              restsOnPause
              onPlayingChange={(playing) => {
                setIsPreviewPaused(!playing);
              }}
              onEnded={showNext}
              {...(onPalette === undefined ? {} : { onPalette })}
              hasSound
              controlsAtTop
              isRoomy
              isHeld={isCovered || isStopped}
              fills
            />
          </motion.div>
        </AnimatePresence>

        <div className="valence-artwork-scrim pointer-events-none absolute inset-0" />

        <motion.div
          key={featured.id}
          variants={staggerVariants}
          initial="hidden"
          animate="shown"
          onPointerEnter={hold}
          onPointerLeave={release}
          className="relative flex flex-col gap-4 self-start px-6 pb-10 pt-24 sm:px-12 sm:pb-14"
        >
          <motion.h1
            variants={revealVariants(prefersReducedMotion)}
            transition={revealTransition(prefersReducedMotion, 'heavy')}
            className={
              isLettered
                ? 'flex'
                : 'max-w-[16ch] text-[clamp(2.75rem,6.5vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-on-scrim'
            }
          >
            {isLettered ? (
              <TitleLogo
                src={titleLogoUrl(featured.id)}
                alt={featured.seriesTitle ?? featured.title}
                className={LOGO_BOX}
                onError={() => {
                  setUnlettered((known) => new Set(known).add(featured.id));
                }}
              />
            ) : (
              (featured.seriesTitle ?? featured.title)
            )}
          </motion.h1>

          <motion.p
            variants={revealVariants(prefersReducedMotion)}
            transition={revealTransition(prefersReducedMotion)}
          >
            <MediaFacts media={featured} hasEpisode={false} size="base" tone="scrim" />
          </motion.p>

          <AnimatePresence initial={false}>
            {told === null ? null : (
              <motion.p
                initial={SYNOPSIS_FOLDED}
                animate={{ opacity: 1, height: 'auto', marginTop: 0 }}
                exit={SYNOPSIS_FOLDED}
                transition={{
                  duration: prefersReducedMotion === true ? 0.2 : 0.55,
                  ease: [0.2, 0, 0, 1],
                }}
                className="line-clamp-3 max-w-[56ch] overflow-hidden text-lg leading-relaxed text-on-scrim/90 drop-shadow-[var(--shadow-legible-tight)]"
              >
                {told}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.div
            variants={revealVariants(prefersReducedMotion)}
            transition={revealTransition(prefersReducedMotion)}
            className="flex flex-wrap items-center gap-3 pt-3"
          >
            <div className="w-full sm:w-[21rem]">
              <PlayWithRestart
                {...(resume === null
                  ? {}
                  : {
                      onStartAgain: () => {
                        onPlay(featured, 0);
                      },
                    })}
              >
                <Button
                  variant="confirm"
                  size="none"
                  className={PLAY_FACE}
                  onClick={() => {
                    onPlay(featured, resume ?? 0);
                  }}
                >
                  <Icon of={PlayFilledIcon} size={18} />
                  {resume === null
                    ? say('common.play')
                    : say('common.resumeFromResume', { resume: formatDuration(resume) })}
                  {resume === null || featured.durationSeconds <= 0 ? null : (
                    <WatchedBar
                      watched={resume / featured.durationSeconds}
                      className="mx-0 w-10 shrink-0 rounded-[2px] bg-on-white/20 [&>span]:rounded-[2px] [&>span]:bg-on-white"
                    />
                  )}
                </Button>
              </PlayWithRestart>
            </div>

            {onInspect === undefined ? null : (
              <Button
                variant="ghost"
                size="none"
                className={cn(PLAY_FACE, 'shadow-none', glassOnArtwork)}
                onClick={() => {
                  onInspect(featured);
                }}
              >
                <Icon of={InfoIcon} size={18} />
                {say('common.moreInfo')}
              </Button>
            )}
          </motion.div>
        </motion.div>

        <div className="mb-8 me-6 flex items-center gap-3 self-end sm:absolute sm:bottom-14 sm:end-12 sm:mb-0 sm:me-0">
          <PageDots
            count={items.length}
            selectedIndex={index}
            labels={items.map((item) => item.title)}
            label={say('screens.hero.featuredItems')}
            tone="overlay"
            onSelect={show}
            {...(isRotating ? { progress: turn } : {})}
          />
        </div>
      </motion.section>
    </div>
  );
};

Hero.displayName = 'Hero';

export { Hero };
