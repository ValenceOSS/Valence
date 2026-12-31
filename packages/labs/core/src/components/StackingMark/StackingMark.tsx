import { Logo } from "@ValenceLabs/core/components/Logo/Logo";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useMatchesMedia } from "@ValenceLabs/core/functions/useMatchesMedia";
import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { loopLayer } from "@ValenceLabs/core/components/StackingMark/loopLayer";
import { settleLayer } from "@ValenceLabs/core/components/StackingMark/settleLayer";
import type { StackingMarkProps } from "@ValenceLabs/core/components/StackingMark/StackingMark.types";
import "@ValenceLabs/core/components/StackingMark/stackingMark.css";

const BANDS = [
  {
    src: "/valence-layers-base.svg",
    after: 0,
    takes: 0.56,
    once: "motion-safe:animate-[v-stacking-drop_var(--takes)_var(--after)_both]",
    loop: "motion-safe:animate-[v-stacking-loop-base_3.2s_var(--after)_infinite_both]",
  },
  {
    src: "/valence-layers-middle.svg",
    after: 0.13,
    takes: 0.54,
    once: "motion-safe:animate-[v-stacking-drop_var(--takes)_var(--after)_both]",
    loop: "motion-safe:animate-[v-stacking-loop-middle_3.2s_var(--after)_infinite_both]",
  },
  {
    src: "/valence-layers-top.svg",
    after: 0.24,
    takes: 0.52,
    once: "motion-safe:animate-[v-stacking-drop_var(--takes)_var(--after)_both]",
    loop: "motion-safe:animate-[v-stacking-loop-top_3.2s_var(--after)_infinite_both]",
  },
] as const;

/**
 * When one layer starts and how long it takes to land, as the variables its animation reads.
 *
 * @param after - How long it waits, in seconds.
 * @param takes - How long it takes to land, in seconds.
 * @returns The layer's style.
 */
const timing = (after: number, takes: number): CSSProperties & Record<`--${string}`, string> => ({
  "--after": `${after.toString()}s`,
  "--takes": `${takes.toString()}s`,
});

/**
 * Valence's mark built the way the brand moves: the base, then the middle, then the top layer
 * dropping in and settling onto the stack with a little give, once, or over and over, with the
 * stack leaving between turns the way it came in played backwards. Told to stop looping, it settles
 * from wherever it has got to rather than stacking from the beginning again. Whoever asked for less
 * motion sees the mark already stacked, and it stays as it is where they stop asking after it has
 * come to rest.
 *
 * @param isLooping - Whether it stacks, holds and lifts away again for ever, for a screen that waits.
 * @param wasLooping - Whether the mark it carries on from was still looping, so it settles from there.
 * @param isStacked - Whether it is simply there, already stacked, where it was seen stacking elsewhere.
 * @param isCurrentColour - Whether it takes the colour of the text around it rather than the ink.
 * @param delay - How long to wait before the first layer drops, in seconds.
 * @param startedAt - When its turn began, on the page's own animation clock, where it carries on from
 *   another mark; the two then keep the same time to the frame however busy the page is between them.
 * @param label - What it is, for anybody who cannot see it; omit where a name sits beside it.
 * @param className - How large it is and where it sits.
 */
const StackingMark = ({
  isLooping = false,
  wasLooping = false,
  isStacked = false,
  isCurrentColour = false,
  delay = 0,
  startedAt,
  label,
  className,
}: StackingMarkProps) => {
  const stack = useRef<HTMLSpanElement>(null);
  const hasSettled = useRef(false);
  const keepsTimeFrom = useRef<number | undefined>(undefined);
  const [hasLooped, setHasLooped] = useState(isLooping || wasLooping);
  const [isAtRest, setIsAtRest] = useState(false);
  const prefersLessMotion = useMatchesMedia("(prefers-reduced-motion: reduce)");

  if (isLooping && !hasLooped) {
    setHasLooped(true);
  }

  if (isLooping && isAtRest) {
    setIsAtRest(false);
  }

  if (hasLooped && !isLooping && prefersLessMotion && !isAtRest) {
    setIsAtRest(true);
  }

  useLayoutEffect(() => {
    if (startedAt === undefined || startedAt === keepsTimeFrom.current) {
      return;
    }

    keepsTimeFrom.current = startedAt;

    for (const layer of stack.current?.children ?? []) {
      if (typeof layer.getAnimations === "function") {
        layer.getAnimations().forEach((dropping) => {
          dropping.startTime = startedAt;
        });
      }
    }
  }, [startedAt]);

  useLayoutEffect(() => {
    if (!hasLooped || isLooping !== hasSettled.current) {
      return;
    }

    hasSettled.current = !isLooping;

    for (const layer of stack.current?.children ?? []) {
      if (typeof layer.getAnimations === "function") {
        layer.getAnimations().forEach(isLooping ? loopLayer : settleLayer);
      }
    }
  }, [isLooping, hasLooped]);

  return (
    <span
      ref={stack}
      {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      style={{ aspectRatio: (140 / 132).toString() }}
      className={cn("relative inline-block shrink-0", className)}
    >
      {BANDS.map((band) => (
        <span
          key={band.src}
          style={timing(delay + band.after, band.takes)}
          className={cn(
            "absolute inset-0 origin-bottom",
            isStacked || isAtRest ? "" : hasLooped ? band.loop : band.once,
          )}
        >
          <Logo
            src={band.src}
            isSolid={!isCurrentColour}
            isCurrentColour={isCurrentColour}
            className="absolute inset-0 h-full"
          />
        </span>
      ))}
    </span>
  );
};

StackingMark.displayName = "StackingMark";

export { StackingMark };
