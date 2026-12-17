import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { closeMorph } from '@ValenceLabs/core/components/Dropdown/closeMorph';
import { openMorph } from '@ValenceLabs/core/components/Dropdown/openMorph';
import type { PreviewCardGroupProps } from '@ValenceLabs/core/components/PreviewCard/PreviewCard.types';
import { PreviewCardGroupContext } from '@ValenceLabs/core/components/PreviewCard/PreviewCardGroupContext';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import '@ValenceLabs/core/components/PreviewCard/preview-card.css';

/** One card shared by the preview cards inside it, which glides to each one the pointer stops on and swaps its content rather than closing and opening again. */
const PreviewCardGroup = ({
  children,
  side = 'top',
  align = 'center',
  list = false,
  delay = 400,
  block = false,
  className,
}: PreviewCardGroupProps) => {
  const handle = useMemo(() => BasePreviewCard.createHandle<ReactNode>(), []);
  const active = useRef<HTMLElement | null>(null);
  const shared = useMemo(() => ({ handle, delay, block, active }), [handle, delay, block]);
  const [open, setOpen] = useState(false);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const opened = useRef(false);
  useLayoutEffect(() => {
    const tr = active.current;
    if (el === null || tr === null) return;
    if (open) {
      if (opened.current) return;
      opened.current = true;
      el.style.setProperty('opacity', '0');
      requestAnimationFrame(() => {
        el.style.removeProperty('opacity');
        if (opened.current) openMorph(el, tr);
      });
      return;
    }
    if (!opened.current) return;
    opened.current = false;
    closeMorph(el, tr);
  }, [open, el]);
  return (
    <PreviewCardGroupContext.Provider value={shared}>
      {children}
      <BasePreviewCard.Root
        handle={handle}
        open={open}
        onOpenChange={(next, details) => {
          if (details.trigger instanceof HTMLElement) active.current = details.trigger;
          setOpen(next);
        }}
      >
        {({ payload }) => (
          <BasePreviewCard.Portal>
            <BasePreviewCard.Positioner
              className="v-preview-pos"
              data-grouped=""
              side={side}
              align={align}
              sideOffset={8}
              collisionPadding={12}
            >
              <BasePreviewCard.Popup
                ref={setEl}
                className={['v-preview', className].filter(Boolean).join(' ')}
                data-list={list || undefined}
                data-grouped=""
              >
                <BasePreviewCard.Viewport className="v-preview-viewport">
                  {payload}
                </BasePreviewCard.Viewport>
              </BasePreviewCard.Popup>
            </BasePreviewCard.Positioner>
          </BasePreviewCard.Portal>
        )}
      </BasePreviewCard.Root>
    </PreviewCardGroupContext.Provider>
  );
};
PreviewCardGroup.displayName = 'PreviewCardGroup';

export { PreviewCardGroup };
