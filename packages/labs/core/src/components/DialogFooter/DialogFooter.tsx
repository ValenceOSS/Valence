import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { DialogFooterProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The foot of a dialog: a note when something went wrong, something to lead with, and the buttons to dismiss or confirm. */
const DialogFooter = ({ confirm, dismiss, lead, note, children }: DialogFooterProps) => (
  <footer className="v-dialog-foot">
    {note === undefined || note === '' ? null : (
      <span role="alert" className="v-dialog-note">
        {note}
      </span>
    )}
    {lead === undefined ? null : <span className="v-dialog-lead">{lead}</span>}
    {dismiss === undefined ? null : (
      <Button
        variant="secondary"
        disabled={dismiss.disabled}
        loading={dismiss.loading}
        onClick={dismiss.onChoose}
      >
        {dismiss.label}
      </Button>
    )}
    {children}
    {confirm === undefined ? null : (
      <Button
        variant={confirm.destructive ? 'error' : 'primary'}
        type={confirm.submit ? 'submit' : 'button'}
        disabled={confirm.disabled}
        loading={confirm.loading}
        onClick={confirm.onChoose}
      >
        {confirm.label}
      </Button>
    )}
  </footer>
);
DialogFooter.displayName = 'DialogFooter';

export { DialogFooter };
