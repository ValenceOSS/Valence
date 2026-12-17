import { Popover as BasePopover } from '@base-ui/react/popover';
import { useLayoutEffect, useRef, useState } from 'react';
import { closeMorph } from '@ValenceLabs/core/components/Dropdown/closeMorph';
import { openMorph } from '@ValenceLabs/core/components/Dropdown/openMorph';
import { useSteadyAnchor } from '@ValenceLabs/core/components/Dropdown/useSteadyAnchor';
import type { PopoverProps } from './Popover.types';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import './popover.css';

/** A panel hung off the control that opened it, for something richer than a menu such as a form or a list with its own controls, which grows out of its trigger like a menu does and stays on screen wherever that trigger is. */
const Popover = ({
  trigger,
  label,
  title,
  actions,
  children,
  open,
  onOpenChange,
  side = 'bottom',
  align = 'end',
  offset = 8,
  className,
}: PopoverProps) => {
  const [inner, setInner] = useState(false);
  const shown = open ?? inner;
  const anchor = useRef<HTMLElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const steady = useSteadyAnchor(anchor);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const opened = useRef(false);
  useLayoutEffect(() => {
    const tr = anchor.current;
    if (el === null || tr === null) return;
    if (shown) {
      if (opened.current) return;
      opened.current = true;
      tr.setAttribute('data-anchor', '');
      el.style.setProperty('opacity', '0');
      requestAnimationFrame(() => {
        el.style.removeProperty('opacity');
        if (opened.current) openMorph(el, tr);
      });
      return;
    }
    if (!opened.current) return;
    opened.current = false;
    closeMorph(el, tr).finished.then(
      () => tr.removeAttribute('data-anchor'),
      () => undefined,
    );
  }, [shown, el]);
  useLayoutEffect(() => () => anchor.current?.removeAttribute('data-anchor'), []);
  return (
    <BasePopover.Root
      open={shown}
      onOpenChange={(next) => {
        setInner(next);
        onOpenChange?.(next);
      }}
    >
      <BasePopover.Trigger
        render={trigger}
        ref={(node: HTMLElement | null) => {
          anchor.current = node;
        }}
      />
      <BasePopover.Portal>
        <BasePopover.Positioner
          anchor={steady}
          className="v-popover-pos"
          side={side}
          align={align}
          sideOffset={offset}
          collisionPadding={12}
          collisionAvoidance={{ side: 'flip', align: 'shift', fallbackAxisSide: 'none' }}
        >
          <BasePopover.Popup
            ref={(node: HTMLDivElement | null) => {
              popup.current = node;
              setEl(node);
            }}
            initialFocus={popup}
            aria-label={title === undefined ? label : undefined}
            className={['v-popover', className].filter(Boolean).join(' ')}
          >
            {title === undefined ? null : (
              <div className="v-popover-head">
                <BasePopover.Title className="v-popover-title">{title}</BasePopover.Title>
                {actions}
              </div>
            )}
            <div className="v-popover-body">{children}</div>
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
};
Popover.displayName = 'Popover';

export { Popover };
