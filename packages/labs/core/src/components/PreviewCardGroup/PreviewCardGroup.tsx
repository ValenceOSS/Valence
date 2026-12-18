import { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { closeMorph } from '@ValenceLabs/core/animations/closeMorph';
import { openMorph } from '@ValenceLabs/core/animations/openMorph';
import type { PreviewCardGroupProps } from '@ValenceLabs/core/components/PreviewCard/PreviewCard.types';
import { PreviewCardGroupContext } from '@ValenceLabs/core/components/PreviewCard/PreviewCardGroupContext';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import { dropdownPositionerStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles';
import { previewCardStyles } from '@ValenceLabs/core/components/PreviewCard/previewCardStyles';
import { cn } from '@ValenceLabs/core/functions/cn';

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
              className={cn(
                dropdownPositionerStyles(),
                'h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) [transition:top_0.3s_var(--ease-out),left_0.3s_var(--ease-out),right_0.3s_var(--ease-out),bottom_0.3s_var(--ease-out),transform_0.3s_var(--ease-out)] motion-reduce:[transition:none]',
              )}
              data-grouped=""
              side={side}
              align={align}
              sideOffset={8}
              collisionPadding={12}
            >
              <BasePreviewCard.Popup
                ref={setEl}
                className={cn(
                  previewCardStyles({ look: list ? 'groupedList' : 'grouped' }),
                  className,
                )}
                data-list={list || undefined}
                data-grouped=""
              >
                <BasePreviewCard.Viewport
                  className={cn(
                    'relative size-full overflow-clip [&>div]:box-border [&>div]:opacity-100 [&>div]:[transition:translate_0.3s_var(--ease-out),opacity_0.15s_var(--ease-out)] [&>div]:[translate:0] data-[activation-direction~=right]:[&_[data-current][data-starting-style]]:opacity-0 data-[activation-direction~=right]:[&_[data-current][data-starting-style]]:[translate:24px_0] data-[activation-direction~=left]:[&_[data-current][data-starting-style]]:opacity-0 data-[activation-direction~=left]:[&_[data-current][data-starting-style]]:[translate:-24px_0] data-[activation-direction~=right]:[&_[data-previous][data-ending-style]]:opacity-0 data-[activation-direction~=right]:[&_[data-previous][data-ending-style]]:[translate:-24px_0] data-[activation-direction~=left]:[&_[data-previous][data-ending-style]]:opacity-0 data-[activation-direction~=left]:[&_[data-previous][data-ending-style]]:[translate:24px_0] motion-reduce:[&>div]:[transition:opacity_0.15s_ease] motion-reduce:[&>div]:[translate:0]!',
                    list
                      ? '[&>div]:flex [&>div]:w-max [&>div]:min-w-[16rem] [&>div]:flex-col [&>div]:p-[5px]'
                      : '[&>div]:w-(--popup-width) [&>div]:px-3.5 [&>div]:py-3',
                  )}
                >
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
