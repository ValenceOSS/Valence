import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { useRef } from "react";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import type { AlertDialogProps } from "@ValenceLabs/core/components/AlertDialog/AlertDialog.types";
import "@ValenceLabs/core/components/Dialog/dialog.css";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dialogBackdropStyles } from "@ValenceLabs/core/components/Dialog/dialogBackdropStyles";
import { dialogFaceStyles } from "@ValenceLabs/core/components/Dialog/dialogFaceStyles";
import { dialogStyles } from "@ValenceLabs/core/components/Dialog/dialogStyles";
import { dialogViewportStyles } from "@ValenceLabs/core/components/Dialog/dialogViewportStyles";
import { usePortalContainer } from "@ValenceLabs/core/functions/usePortalContainer";

/** Asks before something that can't be undone, saying plainly what will happen, and stays open and busy while the work runs so nothing is confirmed twice. */
const AlertDialog = ({
  open,
  onOpenChange,
  title,
  detail,
  confirmLabel,
  dismissLabel = "Cancel",
  destructive = false,
  busy = false,
  onConfirm,
  children,
}: AlertDialogProps) => {
  const home = usePortalContainer();
  const popup = useRef<HTMLDivElement>(null);
  const wayOut = () => popup.current?.querySelector<HTMLElement>(".v-dialog-foot .v-btn") ?? true;
  return (
    <BaseAlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
      }}
    >
      <BaseAlertDialog.Portal container={home}>
        <BaseAlertDialog.Backdrop className={dialogBackdropStyles()} />
        <BaseAlertDialog.Viewport className={dialogViewportStyles()}>
          <BaseAlertDialog.Popup
            ref={popup}
            initialFocus={wayOut}
            className={cn(
              dialogStyles(),
              "v-alert-dialog [&&]:w-[min(28rem,92vw)] [@media(max-width:639px)]:[&&]:w-auto [@media(max-width:639px)]:[&&]:h-auto [@media(max-width:639px)]:[&&]:max-h-none [@media(max-width:639px)]:[&&]:[margin:auto_12px_12px] [@media(max-width:639px)]:[&&]:p-1 [@media(max-width:639px)]:[&&]:[border:1px_solid_var(--color-border)] [@media(max-width:639px)]:[&&]:rounded-[calc(var(--r)+5px)]",
            )}
            data-busy={busy || undefined}
          >
            <div
              className={cn(
                dialogFaceStyles(),
                "[&&]:[--band:64px] [@media(max-width:639px)]:[&&]:rounded-(--r)",
              )}
            >
              <DialogHeader compact>
                <DialogTitle>{title}</DialogTitle>
              </DialogHeader>
              <DialogContent>
                <BaseAlertDialog.Description className="m-0 text-[13px] leading-[1.5] wrap-anywhere text-muted">
                  {detail}
                </BaseAlertDialog.Description>
                {children}
              </DialogContent>
              <DialogFooter
                dismiss={{
                  label: dismissLabel,
                  onChoose: () => onOpenChange(false),
                  disabled: busy,
                }}
                confirm={{ label: confirmLabel, onChoose: onConfirm, loading: busy, destructive }}
              />
            </div>
          </BaseAlertDialog.Popup>
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    </BaseAlertDialog.Root>
  );
};
AlertDialog.displayName = "AlertDialog";

export { AlertDialog };
