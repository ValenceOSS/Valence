import { AudioLines as AudioLinesFilledIcon } from "@keyline-icons/react/fill";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { lyricStanding } from "@ValenceClient/music/lyricStanding";
import { liquidSpring } from "@ValenceLabs/core/animations/liquidSpring";
import { stillTransition } from "@ValenceLabs/core/animations/stillTransition";
import type { LyricLinesProps } from "@ValenceScreens/components/LyricLines/LyricLines.types";
import { t } from "@ValenceI18n/t";

const SCROLLING_KEYS: ReadonlySet<string> = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  t("common.home"),
  t("screens.lyricLines.end"),
  " ",
]);

/**
 * The box a line scrolls within: the nearest thing around it that scrolls up and down.
 *
 * Only that box is moved to keep the sung line in sight. Asking the browser to bring a line into
 * view moves every box around it that can move, the page itself included, which on a page built not
 * to scroll shifts everything under the bar at the top.
 *
 * @param line - The line.
 * @returns The box, or nothing where nothing around it scrolls.
 */
const scrollerOf = (line: HTMLElement): HTMLElement | null => {
  for (let at = line.parentElement; at !== null; at = at.parentElement) {
    const { overflowY } = getComputedStyle(at);

    if (overflowY === "auto" || overflowY === "scroll") {
      return at;
    }
  }

  return null;
};

/**
 * A song's words, one line under another, following along with the music.
 *
 * The line being sung comes up to full size and brightness and the page glides to keep it in the
 * middle; the lines around it ease back — sung ones dimmer than those to come — so the eye is
 * always led to the right place without anything jumping. Only the box the words scroll in moves to
 * keep the sung line in sight — never the page around it. In the immersive look the lines further
 * from the one sung also go out of focus, which keeps a screen full of words from reading as a
 * wall of text. Pressing a timed line goes to it. Somebody who has asked for less movement sees
 * lines brighten and dim with nothing growing, blurring or gliding.
 *
 * @param lyrics - The words, and whether they are timed.
 * @param at - The line being sung, or -1.
 * @param onSeek - Told to go to a line's moment in the song.
 * @param look - On a page of its own, immersive over the song's cover, or small in the panel beside
 *   the music.
 */
const LyricLines = ({ lyrics, at, onSeek, look = "page" }: LyricLinesProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const isStill = prefersReducedMotion === true;
  const lineRefs = useRef(new Map<number, HTMLElement>());
  const listRef = useRef<HTMLOListElement | null>(null);
  const [isDetached, setIsDetached] = useState(false);

  const goToSung = useCallback(() => {
    const line = lineRefs.current.get(at);
    const scroller = line === undefined ? null : scrollerOf(line);

    if (line === undefined || scroller === null) {
      return;
    }

    const shown = scroller.getBoundingClientRect();
    const sung = line.getBoundingClientRect();

    scroller.scrollBy({
      top: sung.top + sung.height / 2 - (shown.top + shown.height / 2),
      behavior: isStill ? "auto" : "smooth",
    });
  }, [at, isStill]);

  useEffect(() => {
    if (!isDetached) {
      goToSung();
    }
  }, [at, isStill, isDetached, goToSung]);

  useEffect(() => {
    setIsDetached(false);
  }, [lyrics]);

  useEffect(() => {
    const list = listRef.current;
    const scroller = list === null ? null : scrollerOf(list);

    if (scroller === null || !lyrics.isSynced) {
      return;
    }

    const detach = () => {
      setIsDetached(true);
    };

    const onKey = (event: KeyboardEvent) => {
      if (SCROLLING_KEYS.has(event.key)) {
        detach();
      }
    };

    scroller.addEventListener("wheel", detach, { passive: true });
    scroller.addEventListener("touchmove", detach, { passive: true });
    scroller.addEventListener("keydown", onKey);

    return () => {
      scroller.removeEventListener("wheel", detach);
      scroller.removeEventListener("touchmove", detach);
      scroller.removeEventListener("keydown", onKey);
    };
  }, [lyrics.isSynced]);

  return (
    <>
      <ol
        ref={listRef}
        className={cn("flex flex-col", look === "panel" ? "gap-2.5" : "gap-4 sm:gap-6")}
      >
        {lyrics.lines.map((line, index) => {
          const { atMs } = line;
          const standing = lyricStanding(index, at, lyrics.isSynced, look === "immersive");
          const words = line.text === "" ? "♪" : line.text;
          const drawn = cn(
            "origin-left text-start",
            look === "panel"
              ? "text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em]"
              : "font-bold leading-[1.12] tracking-[-0.025em]",
            look === "immersive"
              ? "text-[clamp(1.75rem,4vw,3.5rem)]"
              : look === "panel"
                ? ""
                : "text-[clamp(1.5rem,3.6vw,3rem)]",
          );

          return (
            <motion.li
              key={`${index.toString()}-${line.text}`}
              ref={(element: HTMLLIElement | null) => {
                if (element === null) {
                  lineRefs.current.delete(index);
                } else {
                  lineRefs.current.set(index, element);
                }
              }}
              initial={false}
              animate={{
                opacity: standing.opacity,
                scale: isStill ? 1 : standing.scale,
                filter: `blur(${(isStill ? 0 : standing.blur).toString()}px)`,
              }}
              transition={
                isStill
                  ? stillTransition
                  : { ...liquidSpring, opacity: stillTransition, filter: stillTransition }
              }
              className="origin-left"
              {...(index === at ? { "aria-current": "true" } : {})}
            >
              {atMs === null ? (
                <p className={drawn}>{words}</p>
              ) : (
                <Button
                  variant="plain"
                  morph={false}
                  tooltip={false}
                  className={cn(
                    "h-auto justify-start p-0 text-start [font-size:inherit] [&>.v-btn-text]:contents",
                    drawn,
                  )}
                  onClick={() => {
                    onSeek(atMs / 1000);
                  }}
                >
                  {words}
                </Button>
              )}
            </motion.li>
          );
        })}
      </ol>

      {isDetached && at >= 0 ? (
        <div className="pointer-events-none sticky bottom-6 z-10 mt-6 flex justify-center">
          <Button
            shape="pill"
            shadow
            icon={AudioLinesFilledIcon}
            className="pointer-events-auto"
            onClick={() => {
              setIsDetached(false);
            }}
          >
            {t("screens.lyricLines.sync")}
          </Button>
        </div>
      ) : null}
    </>
  );
};

LyricLines.displayName = "LyricLines";

export { LyricLines };
