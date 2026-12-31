import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { useEffect, useRef } from "react";
import type { ScrollAreaProps } from "@ValenceLabs/core/components/ScrollArea/ScrollArea.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { scrollAreaBarStyles } from "@ValenceLabs/core/components/ScrollArea/scrollAreaBarStyles";
import { scrollAreaThumbStyles } from "@ValenceLabs/core/components/ScrollArea/scrollAreaThumbStyles";
import { scrollAreaViewportStyles } from "@ValenceLabs/core/components/ScrollArea/scrollAreaViewportStyles";

/** A box that scrolls, fading an edge only where there's more beyond it, with Valence's own scrollbar; sideways it stays in view and a mouse wheel turns it. */
const ScrollArea = ({
  children,
  label,
  direction = "vertical",
  fade = 24,
  maxHeight,
  disabled = false,
  className,
  contentClassName,
}: ScrollAreaProps) => {
  const viewport = useRef<HTMLDivElement>(null);
  const sideways = direction === "horizontal";
  useEffect(() => {
    const box = viewport.current;
    if (box === null || !sideways) return undefined;
    const turn = (event: WheelEvent) => {
      if (
        disabled ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        box.scrollWidth <= box.clientWidth
      )
        return;
      const before = box.scrollLeft;
      box.scrollLeft += event.deltaY;
      if (box.scrollLeft !== before) event.preventDefault();
    };
    box.addEventListener("wheel", turn, { passive: false });
    return () => box.removeEventListener("wheel", turn);
  }, [sideways, disabled]);
  return (
    <BaseScrollArea.Root
      className={cn(
        "group/scroll relative flex min-h-0 min-w-0 flex-col [--fade:24px] data-disabled:pointer-events-none",
        className,
      )}
      data-direction={direction}
      data-disabled={disabled ? "" : undefined}
      ref={(el) => {
        if (el === null) return;
        el.style.setProperty("--fade", `${fade}px`);
        if (maxHeight !== undefined)
          el.style.setProperty(
            "--max",
            typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
          );
      }}
    >
      <BaseScrollArea.Viewport
        ref={viewport}
        className={scrollAreaViewportStyles({ direction: sideways ? "horizontal" : "vertical" })}
        aria-label={label}
        role={label === undefined ? undefined : "region"}
      >
        <BaseScrollArea.Content className={cn(sideways && "min-w-fit", contentClassName)}>
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      <BaseScrollArea.Scrollbar
        className={cn(
          scrollAreaBarStyles({
            orientation: sideways ? "horizontal" : "vertical",
            disabled,
          }),
        )}
        orientation={sideways ? "horizontal" : "vertical"}
        keepMounted={sideways}
      >
        <BaseScrollArea.Thumb
          className={scrollAreaThumbStyles({ orientation: sideways ? "horizontal" : "vertical" })}
        />
      </BaseScrollArea.Scrollbar>
    </BaseScrollArea.Root>
  );
};
ScrollArea.displayName = "ScrollArea";

export { ScrollArea };
