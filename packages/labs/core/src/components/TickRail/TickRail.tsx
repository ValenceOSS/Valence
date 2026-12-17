import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { TooltipAt } from '@ValenceLabs/core/components/TooltipAt/TooltipAt';
import type { TickRailProps } from './TickRail.types';
import './tick-rail.css';

const ROW = 24;
const REACH = 3;
const REST = 10;
const GROWS = 14;

/** How far a tick grows for a pointer some rows away: in full under it, easing off along half a cosine to nothing three rows out. */
const swellAt = (rows: number) =>
  Math.abs(rows) >= REACH ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * rows) / REACH);

/** A rail of short ticks down the side of a long page, one per section: the ticks swell around the pointer, the one under it previews its section beside the rail, and pressing one goes there; the arrow keys walk the rail. */
const TickRail = ({ label, sections, current, onSelect, className }: TickRailProps) => {
  const rail = useRef<HTMLDivElement>(null);
  const ticks = useRef<(HTMLButtonElement | null)[]>([]);
  const [pointer, setPointer] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const near =
    pointer === null ? focused : Math.max(0, Math.min(sections.length - 1, Math.round(pointer)));
  const shown = near === null ? undefined : sections[near];
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = rail.current?.getBoundingClientRect();
    if (box === undefined) return;
    setPointer((event.clientY - box.top) / ROW - 0.5);
  };
  const walk = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = focused ?? sections.findIndex((s) => s.id === current);
    const to =
      event.key === 'ArrowDown'
        ? at + 1
        : event.key === 'ArrowUp'
          ? at - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? sections.length - 1
              : null;
    if (to === null) return;
    event.preventDefault();
    ticks.current[Math.max(0, Math.min(sections.length - 1, to))]?.focus();
  };
  const tabStop = Math.max(
    0,
    sections.findIndex((s) => s.id === current),
  );
  return (
    <nav className={['v-tickrail', className].filter(Boolean).join(' ')} aria-label={label}>
      <div
        ref={rail}
        className="v-tickrail-ticks"
        data-pointing={pointer !== null || undefined}
        onPointerMove={follow}
        onPointerLeave={() => setPointer(null)}
        onKeyDown={walk}
      >
        {sections.map((section, at) => {
          const focus = pointer ?? focused;
          const swell = focus === null ? 0 : swellAt(at - focus);
          const width = REST + GROWS * swell;
          return (
            <Button
              key={section.id}
              variant="plain"
              morph={false}
              tooltip={false}
              ref={(el) => {
                ticks.current[at] = el;
              }}
              className="v-tickrail-tick"
              data-current={section.id === current || undefined}
              aria-current={section.id === current ? 'location' : undefined}
              aria-label={section.title}
              tabIndex={at === tabStop ? 0 : -1}
              onClick={() => onSelect(section.id)}
              onFocus={() => setFocused(at)}
              onBlur={() => setFocused(null)}
            >
              <span className="v-tickrail-mark" style={{ width }} />
            </Button>
          );
        })}
      </div>
      <TooltipAt
        at={
          shown === undefined || near === null
            ? null
            : { within: rail, x: 36, y: near * ROW + ROW / 2 }
        }
        look="panel"
        side="inline-end"
        offset={8}
      >
        {shown === undefined ? null : (
          <div className="v-tickrail-preview">
            <b>{shown.title}</b>
            {shown.detail === undefined ? null : <span>{shown.detail}</span>}
          </div>
        )}
      </TooltipAt>
    </nav>
  );
};
TickRail.displayName = 'TickRail';

export { TickRail };
