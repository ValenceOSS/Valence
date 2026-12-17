import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';
import { useEffect, useRef } from 'react';
import type { ScrollAreaProps } from './ScrollArea.types';
import './scroll-area.css';

/** A box that scrolls, fading an edge only where there's more beyond it, with Valence's own scrollbar; sideways it stays in view and a mouse wheel turns it. */
const ScrollArea = ({
  children,
  label,
  direction = 'vertical',
  fade = 24,
  maxHeight,
  disabled = false,
  className,
  contentClassName,
}: ScrollAreaProps) => {
  const viewport = useRef<HTMLDivElement>(null);
  const sideways = direction === 'horizontal';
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
    box.addEventListener('wheel', turn, { passive: false });
    return () => box.removeEventListener('wheel', turn);
  }, [sideways, disabled]);
  return (
    <BaseScrollArea.Root
      className={['v-scroll', className].filter(Boolean).join(' ')}
      data-direction={direction}
      data-disabled={disabled ? '' : undefined}
      ref={(el) => {
        if (el === null) return;
        el.style.setProperty('--fade', `${fade}px`);
        if (maxHeight !== undefined)
          el.style.setProperty(
            '--max',
            typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
          );
      }}
    >
      <BaseScrollArea.Viewport
        ref={viewport}
        className="v-scroll-viewport"
        aria-label={label}
        role={label === undefined ? undefined : 'region'}
      >
        <BaseScrollArea.Content
          className={['v-scroll-content', contentClassName].filter(Boolean).join(' ')}
        >
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      <BaseScrollArea.Scrollbar
        className="v-scroll-bar"
        orientation={sideways ? 'horizontal' : 'vertical'}
        keepMounted={sideways}
      >
        <BaseScrollArea.Thumb className="v-scroll-thumb" />
      </BaseScrollArea.Scrollbar>
    </BaseScrollArea.Root>
  );
};
ScrollArea.displayName = 'ScrollArea';

export { ScrollArea };
