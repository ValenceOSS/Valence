import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { AnimatedHeightProps } from "@ValenceLabs/core/components/AnimatedHeight/AnimatedHeight.types";

/**
 * Grows and shrinks to what it holds, smoothly rather than at once, so a dialog whose steps differ in
 * height eases from one to the next instead of jumping; at once for somebody who asked for less
 * movement. What it holds keeps a little room at its edges, so a focused field's ring is not cut off,
 * and is the frame something leaving is laid over while what replaces it arrives.
 *
 * @param children - What it holds.
 * @param className - Extra classes for the caller's own layout.
 */
const AnimatedHeight = ({ children, className }: AnimatedHeightProps) => {
  const inside = useRef<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useLayoutEffect(() => {
    const element = inside.current;

    if (element === null || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const watching = new ResizeObserver(() => {
      setHeight(element.offsetHeight);
    });

    watching.observe(element);

    return () => {
      watching.disconnect();
    };
  }, []);

  return (
    <div
      className={cn(
        "-m-1.5 overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        className,
      )}
      style={{ height }}
    >
      <div ref={inside} className="relative p-1.5">
        {children}
      </div>
    </div>
  );
};

AnimatedHeight.displayName = "AnimatedHeight";

export { AnimatedHeight };
