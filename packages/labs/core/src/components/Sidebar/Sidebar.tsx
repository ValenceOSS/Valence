import { useEffect, useRef, useState } from 'react';
import { SidebarGroup } from '@ValenceLabs/core/components/Sidebar/components/SidebarGroup/SidebarGroup';
import { SidebarToggle } from '@ValenceLabs/core/components/Sidebar/components/SidebarToggle/SidebarToggle';
import { useEdgeFade } from './useEdgeFade';
import { useGlide } from './useGlide';
import type { SidebarProps } from './Sidebar.types';
import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import './sidebar.css';
import { reduced } from '@ValenceLabs/core/animations/reduced';

/** The app's side navigation, with a header and footer around its places: groups of places with a wash that follows the pointer, a rail it can tuck into, and edges that fade while it scrolls. */
const Sidebar = ({
  label,
  groups,
  value,
  onNavigate,
  state = 'open',
  onStateChange,
  look = 'flush',
  layout = 'list',
  placement = 'side',
  header,
  footer,
  className,
}: SidebarProps) => {
  const [pointed, setPointed] = useState<string | null>(null);
  const lit = pointed ?? value;
  const top = placement === 'top';
  const rail = !top && state === 'rail';
  const scroller = useRef<HTMLDivElement>(null);
  const wash = useGlide(scroller, lit);
  const tick = useGlide(scroller, value);
  const point = (next: string | null) => {
    wash.remember();
    setPointed(next);
  };
  const edges = useEdgeFade(scroller);
  const chosenHere = useRef(false);
  useEffect(() => {
    if (chosenHere.current) {
      chosenHere.current = false;
      return;
    }
    scroller.current?.querySelector('[data-current]')?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: reduced() ? 'auto' : 'smooth',
    });
  }, [value]);
  const go = (next: string) => {
    chosenHere.current = true;
    tick.remember();
    onNavigate(next);
  };
  return (
    <nav
      aria-label={label}
      inert={(!top && state === 'hidden') || undefined}
      className={['v-side', className].filter(Boolean).join(' ')}
      data-state={top ? 'open' : state}
      data-look={look}
      data-layout={top ? 'list' : layout}
      data-placement={placement}
    >
      {header === undefined && (onStateChange === undefined || top) ? null : (
        <div className="v-side-top">
          {header === undefined || rail ? null : <div className="v-side-header">{header}</div>}
          {onStateChange === undefined || top ? null : (
            <SidebarToggle open={!rail} onToggle={() => onStateChange(rail ? 'open' : 'rail')} />
          )}
        </div>
      )}
      <div
        ref={scroller}
        className="v-side-scroll"
        data-above={edges.above || undefined}
        data-below={edges.below || undefined}
        onPointerLeave={() => point(null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) point(null);
        }}
      >
        <TooltipGroup side="inline-end">
          {groups.map((group) => (
            <SidebarGroup
              key={group.id}
              {...group}
              value={value}
              lit={lit}
              rail={rail}
              cards={!top && layout === 'cards'}
              washRef={wash.mark}
              tickRef={tick.mark}
              onNavigate={go}
              onPoint={(next) => {
                if (next !== pointed) point(next);
              }}
            />
          ))}
        </TooltipGroup>
      </div>
      {footer === undefined || top || rail ? null : <div className="v-side-foot">{footer}</div>}
    </nav>
  );
};
Sidebar.displayName = 'Sidebar';

export { Sidebar };
