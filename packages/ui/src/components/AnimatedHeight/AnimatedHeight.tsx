import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { spring } from "@ValenceUI/animations/reveal";
import { cn } from "@ValenceUI/cn";
import type { AnimatedHeightProps } from "@ValenceUI/AnimatedHeight.types";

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
  const prefersReducedMotion = useReducedMotionConfig();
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
    <motion.div
      className={cn("-m-1.5 overflow-hidden", className)}
      initial={false}
      animate={{ height }}
      transition={prefersReducedMotion === true ? { duration: 0 } : spring}
    >
      <div ref={inside} className="relative p-1.5">
        {children}
      </div>
    </motion.div>
  );
};

AnimatedHeight.displayName = "AnimatedHeight";

export { AnimatedHeight };
