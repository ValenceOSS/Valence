import { Check } from '@keyline-icons/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { PhotoTile } from '@ValenceLabs/core/components/PhotoTile/PhotoTile';
import { TimelineScrubber } from '@ValenceLabs/core/components/TimelineScrubber/TimelineScrubber';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { PhotoGridProps } from './PhotoGrid.types';
import { entriesOf } from './entriesOf';
import { photoGridCheckStyles } from './photoGridCheckStyles';
import { rangeOf } from './rangeOf';
import { scrubMarksOf } from './scrubMarksOf';

const EMPTY: ReadonlySet<string> = new Set();
const NARROW = 640;
const SMALLER_ON_A_PHONE = 0.62;

/** A whole photo library as one scrolling timeline: days under their own headings, each laid in rows that keep every photo's shape, drawn only as they come into view, with a rail of years beside it for jumping through time and ticks for choosing photos one at a time, by range, by day or by dragging across them. */
const PhotoGrid = ({
  groups,
  selected = EMPTY,
  onSelectedChange,
  onOpen,
  rowHeight = 180,
  gap = 4,
  label = 'Photos',
  className,
}: PhotoGridProps) => {
  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [progress, setProgress] = useState(0);
  const [pinned, setPinned] = useState<string | null>(null);
  const latest = useRef(selected);
  const anchor = useRef<string | null>(null);
  const painting = useRef<boolean | null>(null);
  latest.current = selected;

  useLayoutEffect(() => {
    const [el, inner] = [scroller.current, sheet.current];
    if (el === null || inner === null) return undefined;
    const watch = new ResizeObserver(() =>
      setBox({ width: inner.clientWidth, height: el.clientHeight }),
    );
    watch.observe(el);
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const stop = () => {
      painting.current = null;
    };
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
    return () => {
      removeEventListener('pointerup', stop);
      removeEventListener('pointercancel', stop);
    };
  }, []);

  const target = box.width < NARROW ? Math.round(rowHeight * SMALLER_ON_A_PHONE) : rowHeight;
  const entries = useMemo(
    () => (box.width === 0 ? [] : entriesOf(groups, box.width, target, gap)),
    [groups, box.width, target, gap],
  );
  const marks = useMemo(() => scrubMarksOf(entries, box.height), [entries, box.height]);
  const order = useMemo(() => groups.flatMap((g) => g.photos.map((p) => p.id)), [groups]);
  const starts = useMemo(() => {
    let top = 0;
    return entries.map((entry) => {
      const at = top;
      top += entry.size;
      return at;
    });
  }, [entries]);

  const virtualiser = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scroller.current,
    estimateSize: (n) => entries[n]?.size ?? 0,
    overscan: 4,
  });

  useEffect(() => {
    virtualiser.measure();
  }, [entries, virtualiser]);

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
    const el = scroller.current;
    if (el === null) return;
    const room = el.scrollHeight - el.clientHeight;
    setProgress(room <= 0 ? 0 : el.scrollTop / room);
    let current: string | null = null;
    for (let n = 0; n < entries.length; n += 1) {
      if (starts[n]! > el.scrollTop) break;
      const entry = entries[n]!;
      if (entry.kind === 'head')
        current = starts[n]! + entry.size <= el.scrollTop ? entry.group.title : null;
    }
    setPinned(current);
  };

  const selecting = selected.size > 0;

  return (
    <div className={cn('relative h-[640px] min-h-0 font-sans text-text', className)}>
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        tabIndex={-1}
        className="size-full overflow-y-auto overscroll-contain pe-16 [@media(max-width:639px)]:pe-12 [scrollbar-width:none] [outline:none] [&::-webkit-scrollbar]:hidden"
        onScroll={scrolled}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && selecting) {
            event.preventDefault();
            change(order, false);
          }
        }}
      >
        <div ref={sheet} className="relative w-full" style={{ height: virtualiser.getTotalSize() }}>
          {virtualiser.getVirtualItems().map((item) => {
            const entry = entries[item.index];
            if (entry === undefined) return null;
            if (entry.kind === 'head') {
              const ids = entry.group.photos.map((p) => p.id);
              const all = ids.every((id) => selected.has(id));
              return (
                <div
                  key={item.key}
                  className="group/head absolute inset-x-0 flex items-end gap-1.5 ps-1 pb-1.5"
                  style={{ top: item.start, height: entry.size }}
                  data-selecting={selecting || undefined}
                >
                  <h3 className="m-0 truncate text-[15px] leading-5 font-semibold">
                    {entry.group.title}
                  </h3>
                  <Button
                    variant="plain"
                    morph={false}
                    tooltip={false}
                    pressed={all}
                    aria-label={`Select all from ${entry.group.title}`}
                    className={photoGridCheckStyles()}
                    onClick={() => change(ids, !all)}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-5 place-items-center rounded-[999px] [corner-shape:round] text-on-primary [box-shadow:inset_0_0_0_1.5px_var(--color-muted)] [&_svg]:size-3 [&_svg]:opacity-0 [[aria-pressed=true]>&]:bg-accent [[aria-pressed=true]>&]:[box-shadow:none] [[aria-pressed=true]>&_svg]:opacity-100"
                    >
                      <Check />
                    </span>
                  </Button>
                </div>
              );
            }
            return (
              <div
                key={item.key}
                className="absolute inset-x-0"
                style={{ top: item.start, height: entry.row.height }}
              >
                {entry.row.tiles.map((tile) => (
                  <div
                    key={tile.photo.id}
                    className="absolute top-0 overflow-hidden rounded-[calc(6px*var(--round))]"
                    style={{
                      insetInlineStart: tile.left,
                      width: tile.width,
                      height: entry.row.height,
                    }}
                  >
                    <PhotoTile
                      photo={tile.photo}
                      selected={selected.has(tile.photo.id)}
                      selecting={selecting}
                      onOpen={() => onOpen?.(tile.photo)}
                      onToggle={
                        onSelectedChange === undefined
                          ? undefined
                          : (range) => toggle(tile.photo.id, range)
                      }
                      onPaintStart={() => {
                        painting.current = !latest.current.has(tile.photo.id);
                        anchor.current = tile.photo.id;
                      }}
                      onPaintOver={() => {
                        if (
                          painting.current !== null &&
                          painting.current !== latest.current.has(tile.photo.id)
                        )
                          change([tile.photo.id], painting.current);
                      }}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-2 flex h-11 items-center bg-[color-mix(in_oklab,var(--color-surface)_82%,transparent)] ps-8 text-[15px] font-semibold opacity-0 [backdrop-filter:blur(14px)] [transition:opacity_0.15s_ease] data-shown:opacity-100"
        data-shown={pinned === null ? undefined : ''}
      >
        {pinned}
      </div>
      {marks.length > 1 ? (
        <TimelineScrubber
          marks={marks}
          progress={progress}
          onScrub={(at) => {
            const el = scroller.current;
            if (el !== null) el.scrollTop = at * (el.scrollHeight - el.clientHeight);
          }}
        />
      ) : null}
    </div>
  );
};
PhotoGrid.displayName = 'PhotoGrid';

export { PhotoGrid };
