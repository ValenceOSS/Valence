import { useRef, useState, type PointerEvent, type RefObject } from "react";
import { boxesMeet } from "@ValenceLabs/core/components/FileManager/boxesMeet";

type Marquee = { left: number; top: number; width: number; height: number };

type MarqueeOptions = {
  body: RefObject<HTMLDivElement | null>;
  selected: readonly string[];
  onSelect: (ids: string[]) => void;
  enabled: boolean;
};

const IGNORED = '[data-entry],button,input,a,[role="menu"],[data-marquee-ignore]';

/**
 * Lets a pointer pressed on the empty space between entries drag out a box that selects every
 * entry it touches, adding to what was selected where Shift, ⌘ or Ctrl is held; a press that does
 * not drag clears the selection instead.
 *
 * @param options - The scrolling body holding the entries, what is selected, how to change it, and
 *   whether dragging a box is allowed.
 * @returns The box being dragged, in the body's own coordinates, and the handler that starts one.
 */
const useMarquee = ({ body, selected, onSelect, enabled }: MarqueeOptions) => {
  const [box, setBox] = useState<Marquee | null>(null);
  const start = useRef<{ x: number; y: number; base: readonly string[] } | null>(null);
  const moved = useRef(false);

  const pointOf = (event: PointerEvent<HTMLDivElement>, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    return {
      x: event.clientX - rect.left + el.scrollLeft,
      y: event.clientY - rect.top + el.scrollTop,
    };
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = body.current;
    if (!enabled || el === null || event.button !== 0 || event.pointerType === "touch") return;
    if (event.target instanceof Element && event.target.closest(IGNORED) !== null) return;

    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    start.current = { ...pointOf(event, el), base: additive ? selected : [] };
    moved.current = false;
    el.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = body.current;
    const from = start.current;
    if (el === null || from === null) return;

    const to = pointOf(event, el);
    if (!moved.current && Math.hypot(to.x - from.x, to.y - from.y) < 4) return;
    moved.current = true;

    const next = {
      left: Math.min(from.x, to.x),
      top: Math.min(from.y, to.y),
      width: Math.abs(to.x - from.x),
      height: Math.abs(to.y - from.y),
    };
    setBox(next);

    const rect = el.getBoundingClientRect();
    const onScreen = {
      left: rect.left + next.left - el.scrollLeft,
      top: rect.top + next.top - el.scrollTop,
      right: rect.left + next.left - el.scrollLeft + next.width,
      bottom: rect.top + next.top - el.scrollTop + next.height,
    };
    const hits = [...el.querySelectorAll<HTMLElement>("[data-entry]")]
      .filter((item) => boxesMeet(item.getBoundingClientRect(), onScreen))
      .map((item) => item.dataset["entry"] ?? "");

    onSelect([...new Set([...from.base, ...hits])]);
  };

  const onPointerUp = () => {
    const from = start.current;
    if (from === null) return;
    if (!moved.current) onSelect([...from.base]);
    start.current = null;
    setBox(null);
  };

  return { box, onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
};

export { useMarquee };
