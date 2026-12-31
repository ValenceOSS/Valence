import { useEffect, useRef } from "react";
import { cn } from "@ValenceUI/cn";
import { isMouseWheel } from "@ValenceUI/isMouseWheel";
import { ScrollTrack } from "@ValenceUI/ScrollTrack";
import { useScrollEdges } from "@ValenceUI/useScrollEdges";
import type { ScrollRailProps } from "@ValenceUI/ScrollRail.types";

const EDGE_FADE = 32;

/**
 * A row that scrolls sideways, with Valence's own scrollbar beneath it, which stays in view so it
 * can be dragged or clicked without a trackpad. Whichever end has more beyond it fades into
 * nothing, so a row cut off by its width says so, and one that fits shows no fade at all. A mouse wheel turned over the row scrolls it
 * sideways, and a control in it moved to with the keyboard is brought into view.
 *
 * @param children - What the row holds.
 * @param className - How the row lays out what it holds.
 * @param isDisabled - Whether the row is held still, its track drawn faintly and taking no pointer,
 *   while what it holds cannot be used.
 */
const ScrollRail = ({ children, className, isDisabled = false }: ScrollRailProps) => {
  const row = useRef<HTMLDivElement>(null);
  const { maskImage } = useScrollEdges(row, EDGE_FADE, true);

  useEffect(() => {
    const element = row.current;

    if (element === null || isDisabled) {
      return;
    }

    const wheel = (event: WheelEvent) => {
      const room = element.scrollWidth - element.clientWidth;

      if (room <= 0 || !isMouseWheel(event)) {
        return;
      }

      const next = Math.min(Math.max(element.scrollLeft + event.deltaY, 0), room);

      if (next !== element.scrollLeft) {
        event.preventDefault();
        element.scrollLeft = next;
      }
    };

    element.addEventListener("wheel", wheel, { passive: false });

    return () => {
      element.removeEventListener("wheel", wheel);
    };
  }, [isDisabled]);

  return (
    <div className="flex flex-col gap-1.5">
      <div
        ref={row}
        className={cn(
          "valence-rail",
          isDisabled ? "overflow-x-hidden" : "overflow-x-auto",
          className,
        )}
        style={{ maskImage }}
      >
        {children}
      </div>

      <ScrollTrack targetRef={row} isDisabled={isDisabled} />
    </div>
  );
};

ScrollRail.displayName = "ScrollRail";

export { ScrollRail };
