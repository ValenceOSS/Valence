import { useRef } from "react";
import type { CSSProperties } from "react";
import arrowCurl from "@ValenceDoodles/arrow-curl.svg";
import arrowDown from "@ValenceDoodles/arrow-down.svg";
import circle from "@ValenceDoodles/circle.svg";
import rays from "@ValenceDoodles/rays.svg";
import sparks from "@ValenceDoodles/sparks.svg";
import underline from "@ValenceDoodles/underline.svg";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useReached } from "@ValenceLabs/core/functions/useReached";
import type { DoodleName, DoodleProps } from "@ValenceLabs/core/components/Doodle/Doodle.types";
import "@ValenceLabs/core/components/Doodle/doodle.css";

const MARKS: Readonly<Record<DoodleName, { file: string; sweep: string }>> = {
  arrowCurl: {
    file: arrowCurl,
    sweep: "linear-gradient(to right, black var(--drawn), transparent 0)",
  },
  arrowDown: {
    file: arrowDown,
    sweep: "linear-gradient(to bottom, black var(--drawn), transparent 0)",
  },
  circle: { file: circle, sweep: "conic-gradient(from 20deg, black var(--drawn), transparent 0)" },
  rays: { file: rays, sweep: "linear-gradient(to top right, black var(--drawn), transparent 0)" },
  sparks: { file: sparks, sweep: "linear-gradient(to right, black var(--drawn), transparent 0)" },
  underline: {
    file: underline,
    sweep: "linear-gradient(to right, black var(--drawn), transparent 0)",
  },
};

/**
 * How much of the mark is drawn and how long it waits to start, as its style.
 *
 * @param isDrawn - Whether all of it is drawn.
 * @param delay - How long it waits, in seconds.
 * @returns The style.
 */
const drawing = (
  isDrawn: boolean,
  delay: number,
): CSSProperties & Record<`--${string}`, string> => ({
  "--drawn": isDrawn ? "100%" : "0%",
  transitionDelay: `${delay.toString()}s`,
});

/**
 * A hand-drawn mark beside the words it points at — a ring round a word, an arrow towards a note, a
 * line beneath — which draws itself in as it is scrolled to, as a pen would, and is rubbed out
 * only when the page is scrolled back up past it.
 *
 * The mark is a file referenced by its address and painted through as a mask, so it takes the
 * colour of the text around it and no SVG is inlined; a second mask sweeps along it to draw it in.
 * It says nothing to a screen reader, since the words it decorates already say what it means, and
 * someone who has asked for less motion sees it appear whole.
 *
 * @param of - Which mark.
 * @param delay - How long after it comes into view it starts drawing, in seconds.
 * @param isShown - Whether it may be drawn yet, for a mark that waits on something else on the page
 *   as well as on being seen.
 * @param className - Its size and place, which the caller decides.
 */
const Doodle = ({ of, delay = 0, isShown = true, className }: DoodleProps) => {
  const held = useRef<HTMLSpanElement>(null);
  const isSeen = useReached(held, { amount: 0.6 });
  const { file, sweep } = MARKS[of];
  const masks = `url("${file}"), ${sweep}`;

  return (
    <span
      ref={held}
      aria-hidden
      className={cn(
        "pointer-events-none block bg-current transition-[--drawn] duration-900 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none",
        className,
      )}
      style={{
        ...drawing(isSeen && isShown, delay),
        maskImage: masks,
        WebkitMaskImage: masks,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskComposite: "intersect",
        WebkitMaskComposite: "source-in",
      }}
    />
  );
};

Doodle.displayName = "Doodle";

export { Doodle };
