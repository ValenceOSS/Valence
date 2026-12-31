import { X } from "@keyline-icons/react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { PhotoMoment } from "@ValenceLabs/core/components/PhotoMoment/PhotoMoment";
import { TickRail } from "@ValenceLabs/core/components/TickRail/TickRail";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { PhotoGridProps } from "@ValenceLabs/core/components/PhotoGrid/PhotoGrid.types";
import { columnsFor } from "@ValenceLabs/core/components/PhotoGrid/columnsFor";
import { monthsOf } from "@ValenceLabs/core/components/PhotoGrid/monthsOf";
import { rangeOf } from "@ValenceLabs/core/components/PhotoGrid/rangeOf";
import "@ValenceLabs/core/components/PhotoGrid/photo-grid.css";

const EMPTY: ReadonlySet<string> = new Set();
const GUESS = 460;
const BETWEEN = 16;
const NARROW = 480;

/** A whole photo library as a stream of moments, one card for each outing, drawn only as they come into view, with a rail of months beside it for jumping through time and a bar that floats up with what can be done to the photos once any are ticked. */
const PhotoGrid = ({
  groups,
  selected = EMPTY,
  onSelectedChange,
  onOpen,
  actions,
  tile = 120,
  label = "Photos",
  className,
}: PhotoGridProps) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState<ReadonlySet<string>>(EMPTY);
  const [month, setMonth] = useState("");
  const latest = useRef(selected);
  const anchor = useRef<string | null>(null);
  const painting = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    latest.current = selected;
  }, [selected]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el === null) return undefined;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const stop = () => {
      painting.current = null;
    };
    addEventListener("pointerup", stop);
    addEventListener("pointercancel", stop);
    return () => {
      removeEventListener("pointerup", stop);
      removeEventListener("pointercancel", stop);
    };
  }, []);

  const columns = columnsFor(width - (width < NARROW ? 16 : 48), tile);
  const months = useMemo(() => monthsOf(groups), [groups]);
  const order = useMemo(() => groups.flatMap((g) => g.photos.map((p) => p.id)), [groups]);

  const virtualiser = useVirtualizer({
    count: groups.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => GUESS,
    getItemKey: (n) => groups[n]?.id ?? n,
    gap: BETWEEN,
    overscan: 2,
  });

  const change = (ids: readonly string[], on: boolean) => {
    const next = new Set(latest.current);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    latest.current = next;
    onSelectedChange?.(next);
  };

  const toggle = (id: string, range: boolean) => {
    if (range && anchor.current !== null) change(rangeOf(order, anchor.current, id), true);
    else change([id], !latest.current.has(id));
    anchor.current = id;
  };

  const scrolled = () => {
    const top = scroller.current?.scrollTop ?? 0;
    const first = virtualiser.getVirtualItems().find((item) => item.end > top + 24);
    const group = first === undefined ? undefined : groups[first.index];
    if (group !== undefined) setMonth(`${group.month} ${group.year}`);
  };

  const selecting = selected.size > 0;
  const choosing = onSelectedChange !== undefined;

  return (
    <div className={cn("relative flex h-[680px] min-h-0 gap-2 font-sans text-text", className)}>
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        tabIndex={-1}
        className="min-w-0 flex-1 overflow-y-auto overscroll-contain px-1 pt-1 pb-24 [outline:none] [scrollbar-width:thin]"
        onScroll={scrolled}
        onKeyDown={(event) => {
          if (event.key === "Escape" && selecting) {
            event.preventDefault();
            change(order, false);
          }
        }}
      >
        <div className="relative w-full" style={{ height: virtualiser.getTotalSize() }}>
          {virtualiser.getVirtualItems().map((item) => {
            const group = groups[item.index];
            if (group === undefined) return null;
            return (
              <div
                key={item.key}
                ref={virtualiser.measureElement}
                data-index={item.index}
                className="absolute inset-x-0 top-0"
                style={{ transform: `translateY(${item.start}px)` }}
              >
                <PhotoMoment
                  group={group}
                  columns={columns}
                  expanded={open.has(group.id)}
                  onExpand={(expanded) =>
                    setOpen((now) => {
                      const next = new Set(now);
                      if (expanded) next.add(group.id);
                      else next.delete(group.id);
                      return next;
                    })
                  }
                  selected={selected}
                  selecting={selecting}
                  onOpen={onOpen}
                  onToggle={choosing ? toggle : undefined}
                  onToggleAll={choosing ? change : undefined}
                  onPaintStart={(id) => {
                    painting.current = !latest.current.has(id);
                    anchor.current = id;
                  }}
                  onPaintOver={(id) => {
                    if (painting.current !== null && painting.current !== latest.current.has(id))
                      change([id], painting.current);
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
      {months.length > 1 ? (
        <TickRail
          label="Months"
          sections={months}
          current={month || (months[0]?.id ?? "")}
          className="self-center max-sm:hidden"
          onSelect={(id) => {
            const at = groups.findIndex((g) => `${g.month} ${g.year}` === id);
            if (at === -1) return;
            setMonth(id);
            virtualiser.scrollToIndex(at, { align: "start" });
          }}
        />
      ) : null}
      {selecting ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-5 flex justify-center px-3">
          <div
            role="toolbar"
            aria-label={`${selected.size} selected`}
            className="pointer-events-auto flex max-w-full animate-[v-photo-bar-in_0.36s_var(--bounce-ease)] items-center gap-1 rounded-[calc(40px*var(--round))] bg-(--color-raised) p-1.5 ps-4 [box-shadow:var(--dialog-shadow)] motion-reduce:animate-[v-photo-bar-fade_0.2s_ease]"
          >
            <span className="me-2 text-[14px] font-semibold whitespace-nowrap tabular-nums">
              {selected.size.toLocaleString()} selected
            </span>
            <span className="flex min-w-0 items-center gap-1 overflow-x-auto">{actions}</span>
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              label="Clear selection"
              onClick={() => change(order, false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};
PhotoGrid.displayName = "PhotoGrid";

export { PhotoGrid };
