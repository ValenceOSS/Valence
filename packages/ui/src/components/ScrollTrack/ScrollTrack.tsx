import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@ValenceUI/cn";
import type { PointerEvent } from "react";
import type { ScrollTrackProps } from "@ValenceUI/ScrollTrack.types";

/**
 * Valence's own sideways scrollbar for a box that scrolls sideways, drawn the same everywhere and
 * staying in view rather than fading when left alone, so the box can be moved without a trackpad.
 * It is slim at rest, a little thicker under the pointer, and thick while its thumb is held, so a
 * drag is felt to take. Dragging the thumb moves the box, a press on the track either side of it
 * moves the box a screen that way, and scrolling the box any other way moves the thumb. In a
 * language read from right to left the thumb starts at the right, where the box starts. It draws
 * nothing while everything in the box fits.
 *
 * @param targetRef - The box it scrolls.
 * @param isDisabled - Whether the box is held still, the track drawn faintly and taking no pointer.
 * @param className - Extra classes for the caller's own layout.
 */
const ScrollTrack = ({ targetRef, isDisabled = false, className }: ScrollTrackProps) => {
  const track = useRef<HTMLDivElement>(null);
  const held = useRef<number | null>(null);
  const [view, setView] = useState({ share: 1, along: 0, isRtl: false });
  const [isHeld, setIsHeld] = useState(false);

  useLayoutEffect(() => {
    const element = targetRef.current;

    if (element === null) {
      return;
    }

    const measure = () => {
      const room = element.scrollWidth - element.clientWidth;

      setView({
        share:
          element.scrollWidth === 0 ? 1 : Math.min(1, element.clientWidth / element.scrollWidth),
        along: room <= 0 ? 0 : Math.min(1, Math.abs(element.scrollLeft) / room),
        isRtl: getComputedStyle(element).direction === "rtl",
      });
    };

    measure();
    element.addEventListener("scroll", measure, { passive: true });

    if (typeof ResizeObserver === "undefined") {
      return () => {
        element.removeEventListener("scroll", measure);
      };
    }

    const watching = new ResizeObserver(measure);
    const watchEveryone = () => {
      watching.disconnect();
      watching.observe(element);

      for (const child of element.children) {
        watching.observe(child);
      }

      measure();
    };
    const changing = new MutationObserver(watchEveryone);

    watchEveryone();
    changing.observe(element, { childList: true });

    return () => {
      element.removeEventListener("scroll", measure);
      watching.disconnect();
      changing.disconnect();
    };
  }, [targetRef]);

  const scrollBy = (pixels: number) => {
    const element = targetRef.current;

    if (element !== null) {
      element.scrollLeft += pixels;
    }
  };

  const grab = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}

    held.current = event.clientX;
    setIsHeld(true);
  };

  const letGo = () => {
    held.current = null;
    setIsHeld(false);
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const was = held.current;
    const element = targetRef.current;
    const width = track.current?.clientWidth ?? 0;

    if (was === null || element === null || width === 0) {
      return;
    }

    held.current = event.clientX;
    scrollBy(((event.clientX - was) * element.scrollWidth) / width);
  };

  const jump = (event: PointerEvent<HTMLDivElement>) => {
    const element = targetRef.current;
    const bounds = track.current?.getBoundingClientRect();

    if (element === null || bounds === undefined || bounds.width === 0) {
      return;
    }

    const travelled = view.along * (1 - view.share) * bounds.width;
    const thumbLeft = view.isRtl
      ? bounds.right - travelled - view.share * bounds.width
      : bounds.left + travelled;

    scrollBy(event.clientX < thumbLeft ? -element.clientWidth : element.clientWidth);
  };

  return view.share >= 1 ? null : (
    <div
      ref={track}
      aria-hidden
      data-slot="scroll-track"
      className={cn("group flex h-2.5 shrink-0 items-center", className)}
      onPointerDown={isDisabled ? undefined : jump}
    >
      <div
        className={cn(
          "relative w-full rounded-full bg-text/10 transition-[height] duration-150 ease-out still:transition-none",
          isDisabled ? "h-1" : isHeld ? "h-2.5" : "h-1 group-hover:h-1.5",
        )}
      >
        <div
          className={cn(
            "absolute inset-y-0 rounded-full transition-colors",
            isDisabled
              ? "pointer-events-none bg-text/15"
              : isHeld
                ? "bg-text/60"
                : "bg-text/35 hover:bg-text/50",
          )}
          style={{
            width: `${(view.share * 100).toFixed(3)}%`,
            insetInlineStart: `${(view.along * (1 - view.share) * 100).toFixed(3)}%`,
          }}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        />
      </div>
    </div>
  );
};

ScrollTrack.displayName = "ScrollTrack";

export { ScrollTrack };
