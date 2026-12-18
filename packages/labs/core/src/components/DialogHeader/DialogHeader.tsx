import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { X } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { DialogHeaderProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The head of a dialog, holding its DialogTitle and DialogSubtitle, actions such as help on the right, a close button, and anything that belongs below. */
const DialogHeader = ({
  children,
  below,
  compact = false,
  actions,
  close = false,
  closeLabel = 'Close',
}: DialogHeaderProps) => (
  <header className="v-dialog-head" data-compact={compact || undefined}>
    <div className="v-dialog-head-row">
      <div className="v-dialog-titles">{children}</div>
      {actions === undefined && !close ? null : (
        <div className="v-dialog-actions">
          {actions}
          {close ? (
            <BaseDialog.Close
              render={<Button variant="ghost" size="sm" icon={X} label={closeLabel} />}
            />
          ) : null}
        </div>
      )}
    </div>
    {below}
  </header>
);
DialogHeader.displayName = 'DialogHeader';

export { DialogHeader };
