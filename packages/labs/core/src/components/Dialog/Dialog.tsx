import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useCallback, useEffect, useRef } from 'react';
import type { DialogProps } from './Dialog.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import { coverPage } from '@ValenceLabs/core/functions/coverPage';
import { dialogBackdropStyles } from './dialogBackdropStyles';
import { dialogFaceStyles } from './dialogFaceStyles';
import { dialogStyles } from './dialogStyles';
import { dialogViewportStyles } from './dialogViewportStyles';
import './dialog.css';

/** A window over the page, framed twice like the app's panels, that fades and grows in, holds the page still while it is open and gives focus back where it came from when it closes. */
const Dialog = ({
  open,
  onOpenChange,
  children,
  size = 'default',
  edge,
  holdsOutsideClicks = false,
  instant = false,
  focusFirst = false,
  label,
  className,
  container,
}: DialogProps) => {
  const contained = container === undefined ? undefined : '';
  const popup = useRef<HTMLDivElement>(null);
  const hold = useCallback(
    (el: HTMLDivElement | null) => {
      popup.current = el;
      if (el !== null && edge !== undefined) el.style.setProperty('--edge', edge);
    },
    [edge],
  );
  useEffect(() => {
    if (!open || container !== undefined) {
      return undefined;
    }

    return coverPage();
  }, [open, container]);
  return (
    <BaseDialog.Root
      open={open}
      modal={container === undefined}
      disablePointerDismissal={container !== undefined}
      onOpenChange={(next, details) => {
        if (
          !next &&
          holdsOutsideClicks &&
          (details.reason === 'outside-press' || details.reason === 'escape-key')
        )
          return;
        onOpenChange(next);
      }}
    >
      <BaseDialog.Portal container={container}>
        <BaseDialog.Backdrop
          className={dialogBackdropStyles()}
          data-instant={instant || undefined}
          data-contained={contained}
          forceRender={container !== undefined}
          onClick={
            container === undefined || holdsOutsideClicks ? undefined : () => onOpenChange(false)
          }
        />
        <BaseDialog.Viewport
          className={dialogViewportStyles()}
          data-size={size === 'full' ? size : undefined}
          data-instant={instant || undefined}
          data-contained={contained}
        >
          <BaseDialog.Popup
            ref={hold}
            initialFocus={focusFirst ? true : popup}
            aria-label={label}
            data-instant={instant || undefined}
            className={cn(dialogStyles(), className)}
            data-size={size}
            data-edged={edge === undefined ? undefined : ''}
            data-contained={contained}
          >
            <div className={dialogFaceStyles()}>{children}</div>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
};
Dialog.displayName = 'Dialog';

export { Dialog };
