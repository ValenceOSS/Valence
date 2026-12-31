import { useLayoutEffect, useRef } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { HoverHighlightProps } from "@ValenceLabs/core/components/HoverHighlight/HoverHighlight.types";

/**
 * The soft fill that glides from row to row of a list under the pointer, rather than each row
 * lighting up on its own, appearing where it first lands and fading when the pointer leaves. It
 * jumps straight to each row for somebody who asked for less movement.
 *
 * @param rect - Where it sits, from useSlidingHighlight, or nothing while the pointer is away.
 * @param shape - Whether it is rounded like a row or a pill.
 */
const HoverHighlight = ({ rect, shape = "row" }: HoverHighlightProps) => {
  const fill = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = fill.current;

    if (el === null) {
      return;
    }

    if (rect === null) {
      el.removeAttribute("data-on");

      return;
    }

    const fresh = !el.hasAttribute("data-on");

    if (fresh) {
      el.style.setProperty("transition", "none");
    }

    el.style.setProperty("width", `${rect.width.toString()}px`);
    el.style.setProperty("height", `${rect.height.toString()}px`);
    el.style.setProperty(
      "transform",
      `translate(${rect.left.toString()}px, ${rect.top.toString()}px)`,
    );
    el.setAttribute("data-on", "");

    if (fresh) {
      void el.offsetWidth;
      el.style.removeProperty("transition");
    }
  }, [rect]);

  return (
    <span
      ref={fill}
      aria-hidden
      className={cn(
        "pointer-events-none absolute start-0 top-0 z-0 bg-wash opacity-0 data-on:opacity-100",
        "transition-[transform,width,height,opacity] duration-[220ms,220ms,220ms,150ms] ease-(--ease-out)",
        "motion-reduce:transition-[opacity] motion-reduce:duration-0",
        shape === "pill" ? "rounded-full" : "rounded-tile",
      )}
    />
  );
};
HoverHighlight.displayName = "HoverHighlight";

export { HoverHighlight };
