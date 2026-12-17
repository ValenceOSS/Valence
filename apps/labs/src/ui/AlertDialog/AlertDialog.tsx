import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { useRef } from 'react';
import { DialogContent } from '../Dialog/DialogContent';
import { DialogFooter } from '../Dialog/DialogFooter';
import { DialogHeader } from '../Dialog/DialogHeader';
import { DialogTitle } from '../Dialog/DialogTitle';
import type { AlertDialogProps } from './AlertDialog.types';
import '../Dialog/dialog.css';
import './alert-dialog.css';

/** Asks before something that can't be undone, saying plainly what will happen, and stays open and busy while the work runs so nothing is confirmed twice. */
const AlertDialog = ({ open, onOpenChange, title, detail, confirmLabel, dismissLabel = 'Cancel', destructive = false, busy = false, onConfirm, children }: AlertDialogProps) => {
  const popup = useRef<HTMLDivElement>(null);
  const wayOut = () => popup.current?.querySelector<HTMLElement>('.v-dialog-foot .v-btn') ?? true;
  return (
    <BaseAlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
      }}
    >
      <BaseAlertDialog.Portal>
        <BaseAlertDialog.Backdrop className="v-dialog-backdrop" />
        <BaseAlertDialog.Viewport className="v-dialog-viewport">
          <BaseAlertDialog.Popup ref={popup} initialFocus={wayOut} className="v-dialog v-alert-dialog" data-busy={busy || undefined}>
            <div className="v-dialog-face">
              <DialogHeader compact>
                <DialogTitle>{title}</DialogTitle>
              </DialogHeader>
              <DialogContent>
                <BaseAlertDialog.Description className="v-alert-detail">{detail}</BaseAlertDialog.Description>
                {children}
              </DialogContent>
              <DialogFooter
                dismiss={{ label: dismissLabel, onChoose: () => onOpenChange(false), disabled: busy }}
                confirm={{ label: confirmLabel, onChoose: onConfirm, loading: busy, destructive }}
              />
            </div>
          </BaseAlertDialog.Popup>
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    </BaseAlertDialog.Root>
  );
};
AlertDialog.displayName = 'AlertDialog';

export { AlertDialog };
