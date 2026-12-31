import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { ListRowAnswerContext } from "@ValenceLabs/core/components/ListRow/ListRowAnswerContext";
import { useCallback, useEffect, useRef } from "react";
import type { DialogProps } from "@ValenceLabs/core/components/Dialog/Dialog.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { coverPage } from "@ValenceLabs/core/functions/coverPage";
import { dialogBackdropStyles } from "@ValenceLabs/core/components/Dialog/dialogBackdropStyles";
import { dialogFaceStyles } from "@ValenceLabs/core/components/Dialog/dialogFaceStyles";
import { dialogStyles } from "@ValenceLabs/core/components/Dialog/dialogStyles";
import { dialogViewportStyles } from "@ValenceLabs/core/components/Dialog/dialogViewportStyles";
import { useSheetDrag } from "@ValenceLabs/core/components/Dialog/useSheetDrag";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";
import "@ValenceLabs/core/components/Dialog/dialog.css";

/** A window over the page, framed twice like the app's panels, that fades and grows in, or as a sheet rises from the foot of the screen with a grabber that pulls it away, holds the page still while it is open and gives focus back where it came from when it closes. */
const Dialog = ({
  open,
  onOpenChange,
  children,
  size = "default",
  edge,
  holdsOutsideClicks = false,
  instant = false,
  focusFirst = false,
  label,
  className,
  container,
  closeLabel = "Close",
}: DialogProps) => {
  const home = usePortalContainer();
  const contained = container === undefined ? undefined : "";
  const popup = useRef<HTMLDivElement>(null);
  const hold = useCallback(
    (el: HTMLDivElement | null) => {
      popup.current = el;
      if (el !== null && edge !== undefined) el.style.setProperty("--edge", edge);
    },
    [edge],
  );
  const pull = useSheetDrag(popup, () => onOpenChange(false), size === "sheet" && reduced());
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
          (details.reason === "outside-press" || details.reason === "escape-key")
        )
          return;
        onOpenChange(next);
      }}
    >
      <BaseDialog.Portal container={container ?? home}>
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
          data-size={size === "full" || size === "sheet" ? size : undefined}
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
            data-edged={edge === undefined ? undefined : ""}
            data-contained={contained}
          >
            <div className={dialogFaceStyles()}>
              {size === "sheet" ? (
                <Button
                  variant="plain"
                  aria-label={closeLabel}
                  tooltip={false}
                  {...pull}
                  className="group/grabber absolute inset-x-0 top-0 z-20 mx-auto flex h-5 w-24 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-12 rounded-full bg-text/25 [transition:background-color_0.15s_var(--ease-out)] pointer-fine:group-hover/grabber:bg-text/50"
                  />
                </Button>
              ) : null}
              <ListRowAnswerContext value={false}>{children}</ListRowAnswerContext>
            </div>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
};
Dialog.displayName = "Dialog";

export { Dialog };
