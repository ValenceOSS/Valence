import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotionConfig,
} from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Logo } from "@ValenceLabs/core/components/Logo/Logo";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { liquidSpring } from "@ValenceLabs/core/animations/liquidSpring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import { cn } from "@ValenceLabs/core/functions/cn";
import { layoutBoxOf } from "@ValenceLabs/core/functions/layoutBoxOf";
import { openSpring } from "@ValenceScreens/motion/openSpring";
import { splashHandover } from "@ValenceScreens/components/SplashScreen/splashHandover";
import { splashIntro } from "@ValenceScreens/components/SplashScreen/splashIntro";
import type { SplashScreenProps } from "@ValenceScreens/components/SplashScreen/SplashScreen.types";
import { t } from "@ValenceI18n/t";

const OURS = "valence";

const HELD_BY_A_SPLASH = "splash";

const MARK_RISES_MILLISECONDS = 220;

const NAME_PAUSE_MILLISECONDS = 450;

const CARD_RADIUS = 20;

const INSET = `inset(12px 12px 12px 12px round ${CARD_RADIUS.toString()}px)`;

const EDGE_TO_EDGE = "inset(0px 0px 0px 0px round 0px)";

const CARD_OPENS_SECONDS = 1.2;

const LANDS_MILLISECONDS = 650;

const RING_FADES_MILLISECONDS = 300;

const TICK_DRAWS_MILLISECONDS = 420;

const FADES_MILLISECONDS = 260;

const NAME_FADES_MILLISECONDS = 160;

const NAME_AT_MILLISECONDS = MARK_RISES_MILLISECONDS + NAME_PAUSE_MILLISECONDS;

const SHORT_NAME_LENGTH = 10;

const NAME_HOLDS_MILLISECONDS = 600;

const MARK_HOLDS_BEFORE_FAILURE_MILLISECONDS = 650;

/**
 * Listens for a splash screen arriving or going, so a waiting one can step out for a failing one.
 *
 * @param listener - Told when one arrives or goes.
 * @returns A way to stop listening.
 */
const listenForSplashes = (listener: () => void) => {
  splashHandover.listeners.add(listener);

  return () => {
    splashHandover.listeners.delete(listener);
  };
};

/**
 * Says whether a splash screen saying a failure is up.
 *
 * @returns Whether one is.
 */
const isAFailureUp = () => splashHandover.failing > 0;

/**
 * Counts a splash screen in or out of those waiting or failing, and tells the others.
 *
 * @param kind - Whether it is waiting or saying a failure.
 * @param change - One in, or one out.
 */
const countSplash = (kind: "failing" | "waiting", change: 1 | -1) => {
  splashHandover[kind] += change;
  splashHandover.listeners.forEach((listener) => {
    listener();
  });
};

/**
 * Holds the screen with the platform's own mark while the application works out what it is showing
 * — whether setup is done, who is signed in, and what was being watched. Its own mark, since this
 * is the first thing anybody sees, and little else while it waits: the mark itself moves, with a
 * slim bar beneath it sliding along to say something is under way.
 * Should the wait fail, a ring at the foot says so, with why and a way to try again.
 *
 * The mark rises into place and, once everything has arrived, the name opens out beside it, letter
 * by letter, as it does at the top of the home page, and holds a moment before the page is shown. That only holds while the platform is called Valence: an operator who
 * has renamed it gets the name set instead, since the mark is not theirs to stand for.
 *
 * Everything sits on a rounded card inset from the edges of the page, which in a desktop window is
 * what lies below the window's own bar. It fills the page edge to
 * edge while it waits, and as the name opens out its edges draw in to their place and its corners round,
 * rather than the whole card shrinking. When it leaves, the ground around the card fades to show
 * the page, and where the page has a card at the top marked as the place to land — the home page's
 * featured title — the splash card's edges draw in onto it before the splash card fades over it.
 * Where that card rests is measured once the page has laid itself out, leaving out the slide the
 * page arrives with, so the splash card lands where the card will be rather than where it was
 * partway through arriving.
 * The edges are moved a frame at a time from here rather than handed to the browser to animate, since
 * Chromium stops drawing a clip it animates itself partway in, and then jumps to where it ends.
 * While it leaves it sinks beneath the bar along the top, so the mark flying to its place there is
 * never covered by the card it left, and the name it leaves behind fades quickly where it stands.
 *
 * A splash screen drawn in place of another carries on the opening from where it had got to, so
 * the hand-over between them never shows the mark rising twice, and the two marks count as one that
 * never moved, rather than the second fading in over the first.
 *
 * The ground it holds is opaque until the mark has finished travelling, and only then fades. A
 * screen that vanishes the moment the mark sets off shows the page arriving underneath a logo still
 * in flight, which reads as two things happening rather than one handing over to the other.
 *
 * @param name - What the platform is called, which may have been renamed by an operator.
 * @param label - What is being waited for, read out to anybody who cannot see the screen.
 * @param mark - What is held up beside the name, where it is not Valence's own mark.
 * @param hasOwnEntrance - Whether the mark animates its own arrival, so it is not also raised into
 *   place.
 * @param isReady - Whether what was being waited for has arrived, which opens the name and turns the status mark's
 *   running arc into a tick and then fades it.
 * @param failure - Why what was being waited for could not be had, which turns the mark into a
 *   cross and says so beneath it rather than leaving the screen turning.
 * @param failureView - What says the failure in the mark's place, where the screen draws it itself
 *   rather than beneath the mark; the mark is held a moment first, then steps aside as it rises
 *   into place, so the screen is seen turning from waiting to failing. A splash screen still
 *   waiting steps out for it on the spot, since it carries on from the same frame; where none is up,
 *   it fades in over the page.
 * @param onTryAgain - Called to ask again, offered beside a failure.
 * @param isTryingAgain - Whether it is asking again now, which turns the mark back to running.
 * @param marksPlace - The name the mark travels under, where it goes on to somewhere else.
 * @param hasMark - Whether this screen is the one holding the mark. False once the mark has been
 *   handed on, so that two of them are never on screen under the same name.
 * @param isLeaving - Whether the ground is fading, which it does once the mark has landed.
 * @param onIntroDone - Told once the mark, the name and the card have all finished arriving and
 *   the ring has filled and faded, which is the soonest the screen should be let go of.
 * @param onLeft - Told once it has finished leaving, so it can be taken away.
 */
const SplashScreen = ({
  name = t("common.valence"),
  label = t("common.loading"),
  mark,
  isReady = false,
  failure = null,
  failureView,
  onTryAgain,
  isTryingAgain = false,
  hasOwnEntrance = false,
  marksPlace,
  hasMark = true,
  isLeaving = false,
  onIntroDone,
  onLeft,
}: SplashScreenProps) => {
  const prefersReducedMotion = useReducedMotionConfig();

  const finalMark =
    mark ?? (name.toLowerCase() === OURS ? <Logo size={56} isSolid label={name} /> : null);
  const [startedAt] = useState(() => {
    splashIntro.startedAt ??= Date.now();

    return splashIntro.startedAt;
  });
  const isFailureSplash = failureView !== undefined;
  const [tookOver] = useState(() => splashHandover.waiting > 0);
  const [nameWidthAtHandover] = useState(() => {
    const open = tookOver ? document.querySelector("[data-splash-name]") : null;

    return open instanceof HTMLElement ? open.getBoundingClientRect().width : 0;
  });
  const [isCarryingOn] = useState(
    () => (!isFailureSplash || tookOver) && Date.now() - startedAt > 50,
  );
  const fadesIn = isFailureSplash && !tookOver && prefersReducedMotion !== true;
  const hasSteppedOut =
    useSyncExternalStore(listenForSplashes, isAFailureUp, isAFailureUp) && !isFailureSplash;

  useEffect(() => {
    if (!isFailureSplash && isLeaving) {
      return undefined;
    }

    const kind = isFailureSplash ? "failing" : "waiting";

    countSplash(kind, 1);

    return () => {
      countSplash(kind, -1);
    };
  }, [isFailureSplash, isLeaving]);
  const [hadLanded] = useState(() => Date.now() - startedAt >= NAME_AT_MILLISECONDS);
  const [hasNameOpened, setHasNameOpened] = useState(false);
  const [isRingFull, setIsRingFull] = useState(false);
  const ringFilled = useCallback(() => {
    setIsRingFull(true);
  }, []);
  const hasFailed = failure !== null && !isTryingAgain;
  const ringStatus = hasFailed ? "failed" : isReady ? "done" : "running";
  const isNameShown = isReady && !hasFailed;

  const [hasMarkHeld, setHasMarkHeld] = useState(false);
  const isFailureDrawn = hasFailed && failureView !== undefined && hasMarkHeld;

  useEffect(() => {
    const held = setTimeout(
      () => {
        setHasMarkHeld(true);
      },
      prefersReducedMotion === true ? 0 : MARK_HOLDS_BEFORE_FAILURE_MILLISECONDS,
    );

    return () => {
      clearTimeout(held);
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!isReady || hasFailed) {
      return undefined;
    }

    const ticked = setTimeout(
      ringFilled,
      prefersReducedMotion === true ? 0 : TICK_DRAWS_MILLISECONDS,
    );

    return () => {
      clearTimeout(ticked);
    };
  }, [isReady, hasFailed, prefersReducedMotion, ringFilled]);

  useEffect(() => {
    if (!isRingFull || (!hasNameOpened && prefersReducedMotion !== true)) {
      return undefined;
    }

    const lets = setTimeout(
      () => {
        onIntroDone?.();
      },
      prefersReducedMotion === true ? 0 : NAME_HOLDS_MILLISECONDS,
    );

    return () => {
      clearTimeout(lets);
    };
  }, [hasNameOpened, isRingFull, prefersReducedMotion, onIntroDone]);

  const ground = useRef<HTMLDivElement>(null);
  const [landing, setLanding] = useState<{ clip: string | null } | null>(null);

  useEffect(() => {
    if (!isLeaving) {
      return undefined;
    }

    let gone: ReturnType<typeof setTimeout> | undefined;
    let second = 0;

    const land = () => {
      const found = document.querySelector("[data-splash-lands]");
      const target = found instanceof HTMLElement ? layoutBoxOf(found) : null;
      const within = ground.current?.getBoundingClientRect() ?? new DOMRect();
      const isOnScreen = target !== null && target.top < within.bottom && target.height > 0;

      if (!isOnScreen || prefersReducedMotion === true) {
        setLanding({ clip: null });
      } else {
        setLanding({
          clip: `inset(${Math.max(0, target.top - within.top).toString()}px ${Math.max(0, within.right - target.left - target.width).toString()}px ${Math.max(0, within.bottom - target.top - target.height).toString()}px ${Math.max(0, target.left - within.left).toString()}px round ${CARD_RADIUS.toString()}px)`,
        });
      }

      gone = setTimeout(
        () => {
          onLeft?.();
        },
        isOnScreen && prefersReducedMotion !== true
          ? LANDS_MILLISECONDS + FADES_MILLISECONDS
          : FADES_MILLISECONDS,
      );
    };

    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(land);
    });

    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      clearTimeout(gone);
    };
  }, [isLeaving, prefersReducedMotion, onLeft]);

  const landsOn = isLeaving ? (landing?.clip ?? null) : null;
  const isLanding = landsOn !== null;
  const edges = landsOn ?? (isNameShown || isLeaving ? INSET : EDGE_TO_EDGE);
  const clipPath = useMotionValue(
    prefersReducedMotion === true || hadLanded ? edges : EDGE_TO_EDGE,
  );

  useEffect(() => {
    const drawingIn = animate(
      clipPath,
      edges,
      prefersReducedMotion === true
        ? stillTransition
        : {
            duration: isLanding ? LANDS_MILLISECONDS / 1000 : CARD_OPENS_SECONDS,
            ease: [0.22, 1, 0.36, 1],
          },
    );

    return () => {
      drawingIn.stop();
    };
  }, [clipPath, edges, isLanding, prefersReducedMotion]);

  if (hasSteppedOut) {
    return null;
  }

  return (
    <div
      ref={ground}
      role="status"
      aria-label={label}
      aria-busy={!hasFailed}
      className={`valence-below-the-bar ${isLeaving ? "pointer-events-none z-20" : "z-50"}`}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-[var(--frame-back)]"
        initial={fadesIn ? { opacity: 0 } : false}
        animate={{ opacity: isLeaving ? 0 : 1 }}
        transition={{ duration: FADES_MILLISECONDS / 1000, ease: "easeOut" }}
      />

      <motion.div
        initial={fadesIn ? { opacity: 0 } : false}
        animate={{ opacity: isLeaving && landing !== null ? 0 : 1 }}
        transition={
          prefersReducedMotion === true
            ? stillTransition
            : {
                delay: isLanding ? LANDS_MILLISECONDS / 1000 : 0,
                duration: FADES_MILLISECONDS / 1000,
                ease: "easeOut",
              }
        }
        style={{ clipPath }}
        className="absolute inset-0 flex items-center justify-center bg-surface"
      >
        <AnimatePresence>
          {!hasMark || isFailureDrawn ? null : (
            <motion.span
              key="mark"
              {...(marksPlace === undefined ? {} : { layoutId: marksPlace })}
              layoutDependency={HELD_BY_A_SPLASH}
              initial={
                isCarryingOn || hasOwnEntrance
                  ? false
                  : { opacity: 0, y: prefersReducedMotion === true ? 0 : 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: prefersReducedMotion === true ? 0 : -10 }}
              transition={{
                opacity: { duration: 0.22, ease: "easeOut" },
                y: { duration: 0.22, ease: "easeOut" },
                layout: prefersReducedMotion === true ? stillTransition : liquidSpring,
              }}
              className="flex items-center justify-center"
            >
              {finalMark}
            </motion.span>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!isFailureDrawn ? null : (
            <motion.div
              key="failure-view"
              initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1], delay: 0.12 }}
              className="absolute inset-0 flex items-center justify-center p-6"
            >
              {failureView}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!hasMark ? null : (
            <motion.span
              key="name"
              aria-hidden
              className={cn(
                "max-w-[calc(100vw-7.5rem)] overflow-hidden whitespace-nowrap font-wordmark font-[800] tracking-[-0.045em]",
                hasNameOpened ? "text-ellipsis" : "",
                name.length > SHORT_NAME_LENGTH ? "text-4xl sm:text-6xl" : "text-6xl",
              )}
              data-splash-name=""
              initial={{ width: nameWidthAtHandover }}
              animate={{ width: isNameShown ? "auto" : 0 }}
              exit={{
                opacity: 0,
                transition:
                  prefersReducedMotion === true
                    ? stillTransition
                    : { duration: NAME_FADES_MILLISECONDS / 1000, ease: "easeOut" },
              }}
              transition={prefersReducedMotion === true ? { duration: 0 } : openSpring}
              onAnimationComplete={() => {
                if (isNameShown) {
                  setHasNameOpened(true);
                }
              }}
            >
              <span className="ps-[0.25em]">{name}</span>
            </motion.span>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!hasMark || isReady || failure !== null ? null : (
            <motion.span
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut", delay: 0.2 }}
              className="absolute bottom-16 w-40"
            >
              <Progress label={label} value={null} full thin />
            </motion.span>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {failure === null || isRingFull || failureView !== undefined ? null : (
            <motion.span
              key="spinner"
              exit={{ opacity: 0 }}
              transition={{
                duration: prefersReducedMotion === true ? 0 : RING_FADES_MILLISECONDS / 1000,
                ease: "easeOut",
              }}
              className="absolute bottom-16 flex w-[min(24rem,calc(100vw-3rem))] flex-col items-center gap-4 text-center text-text/40"
            >
              <Spinner label={label} status={ringStatus} size="lg" />

              <motion.span
                key="failure"
                initial={{ opacity: 0, y: prefersReducedMotion === true ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                role="alert"
                className="flex flex-col items-center gap-1.5"
              >
                <span className="text-base font-medium text-text">{failure.title}</span>
                <span className="text-sm leading-snug text-muted">{failure.detail}</span>

                {onTryAgain === undefined ? null : (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={isTryingAgain}
                    onClick={onTryAgain}
                    className="mt-2"
                  >
                    {t("common.tryAgain")}
                  </Button>
                )}
              </motion.span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

SplashScreen.displayName = "SplashScreen";

export { SplashScreen };
