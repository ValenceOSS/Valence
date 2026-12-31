import { useRef } from "react";
import { cn } from "@ValenceUI/cn";
import { useScrollEdges } from "@ValenceUI/useScrollEdges";
import type { ScrollFadeProps } from "@ValenceUI/ScrollFade.types";

/**
 * A box that scrolls up and down and fades its top and bottom edges into nothing only where there is
 * more to scroll to, beside a slim scrollbar, so a list cut off by its height says so, and one that
 * fits shows no fade at all. The caller gives it the height it may reach. While there is more to
 * scroll to it can be focused, so the keyboard can scroll it in Safari, which does not focus a box
 * that scrolls by itself.
 *
 * @param children - What scrolls.
 * @param label - What the box holds, which names it as a region for anybody moving through the
 *   page by its landmarks or focusing it to scroll.
 * @param fade - How far into the box each edge fades, in pixels.
 * @param slot - What it is marked as, for whatever finds it by that; a scroll fade unless said.
 * @param className - Extra classes, such as its greatest height.
 */
const ScrollFade = ({
  children,
  fade = 32,
  label,
  slot = "scroll-fade",
  className,
}: ScrollFadeProps) => {
  const scroller = useRef<HTMLDivElement>(null);
  const { isBefore, isAfter, maskImage } = useScrollEdges(scroller, fade);

  return (
    <div
      ref={scroller}
      data-slot={slot}
      {...(isBefore ? { "data-more-above": "" } : {})}
      {...(isAfter ? { "data-more-below": "" } : {})}
      {...(isBefore || isAfter ? { tabIndex: 0 } : {})}
      {...(label === undefined ? {} : { role: "region", "aria-label": label })}
      className={cn(
        "valence-scrollbar min-h-0 overflow-y-auto overscroll-contain rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent",
        className,
      )}
      style={{ maskImage }}
    >
      {children}
    </div>
  );
};

ScrollFade.displayName = "ScrollFade";

export { ScrollFade };
