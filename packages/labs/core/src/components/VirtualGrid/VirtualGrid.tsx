import { Fragment, useEffect, useRef, useState } from "react";
import { useVirtualizer, useWindowVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@ValenceLabs/core/functions/cn";
import { columnsIn } from "@ValenceLabs/core/components/VirtualGrid/columnsIn";
import { scrollMarginIn } from "@ValenceLabs/core/functions/scrollMarginIn";
import { scrollerAbove } from "@ValenceLabs/core/functions/scrollerAbove";
import type { VirtualGridProps } from "@ValenceLabs/core/components/VirtualGrid/VirtualGrid.types";

const OVERSCAN_ROWS = 6;

const ROWS_BEFORE_MEASURED = 6;

/**
 * A grid that draws only the rows on screen, however many things it is given — the rest are room
 * kept open above and below, so a list of thousands costs the browser a screenful.
 *
 * It measures rather than guesses: how wide it is decides how many fit across, and each row is
 * measured as it is drawn, so a row of cards whose titles wrap to two lines pushes the rest down by
 * exactly as much as it should. It rides whatever scrolls it: the window on most pages, which is
 * what the browser puts back where it was, or the panel it sits in where that panel scrolls by
 * itself, as the music page's does.
 *
 * @param count - How many things there are.
 * @param children - Draws the thing at an index.
 * @param leastCardWidth - The narrowest a card may be drawn, which decides how many fit across.
 * @param rowHeight - What a row is worth before it has been measured.
 * @param gap - The room between two cards, across and down.
 * @param label - What the grid holds, for anybody who cannot see it.
 * @param isList - Whether the grid is a list, its cells being its items, as a collection's titles
 *   are.
 * @param className - Extra classes for the caller's own layout.
 */
const VirtualGrid = ({
  count,
  children,
  leastCardWidth,
  rowHeight,
  gap = 16,
  label,
  isList = false,
  className,
}: VirtualGridProps) => {
  const laneRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const lane = laneRef.current;

    if (lane === null) {
      return;
    }

    const above = scrollerAbove(lane);
    const scrolledBy = above === document.documentElement ? null : above;

    setScroller(scrolledBy);
    setWidth(lane.clientWidth);
    setScrollMargin(scrollMarginIn(lane, scrolledBy));

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const watching = new ResizeObserver(([entry]) => {
      setWidth(entry?.contentRect.width ?? lane.clientWidth);
      setScrollMargin(scrollMarginIn(lane, scrolledBy));
    });

    watching.observe(lane);

    return () => {
      watching.disconnect();
    };
  }, []);

  const columns = columnsIn(width, leastCardWidth, gap);
  const rows = Math.ceil(count / columns);

  const sizing = {
    count: rows,
    estimateSize: () => rowHeight + gap,
    overscan: OVERSCAN_ROWS,
    scrollMargin,
  };
  const inWindow = useWindowVirtualizer({ ...sizing, enabled: scroller === null });
  const inPanel = useVirtualizer({
    ...sizing,
    getScrollElement: () => scroller,
    enabled: scroller !== null,
  });
  const virtualiser = scroller === null ? inWindow : inPanel;
  const isMeasured = (virtualiser.scrollRect?.height ?? 0) > 0;
  const drawn = isMeasured
    ? virtualiser.getVirtualItems()
    : Array.from({ length: Math.min(rows, ROWS_BEFORE_MEASURED) }, (_, index) => ({
        key: index,
        index,
        start: virtualiser.options.scrollMargin + index * (rowHeight + gap),
      }));

  return (
    <div
      ref={laneRef}
      className={cn("relative w-full", className)}
      aria-label={label}
      {...(isList ? { role: "list" } : {})}
    >
      <div
        className="relative w-full"
        style={{ height: `${virtualiser.getTotalSize().toString()}px` }}
      >
        {drawn.map((row) => (
          <div
            key={row.key}
            ref={virtualiser.measureElement}
            data-index={row.index}
            className="absolute inset-x-0 top-0 grid"
            style={{
              gap: `${gap.toString()}px`,
              gridTemplateColumns: `repeat(${columns.toString()}, minmax(0, 1fr))`,
              paddingBottom: `${gap.toString()}px`,
              transform: `translateY(${(row.start - virtualiser.options.scrollMargin).toString()}px)`,
            }}
          >
            {Array.from({ length: columns }, (_, column) => row.index * columns + column)
              .filter((at) => at < count)
              .map((at) => (
                <Fragment key={at}>{children(at)}</Fragment>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
};

VirtualGrid.displayName = "VirtualGrid";

export { VirtualGrid };
