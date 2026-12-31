import { dialogHeadStyles } from "@ValenceLabs/core/components/DialogHeader/dialogHeadStyles";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { DialogHeaderProps } from "@ValenceLabs/core/components/Dialog/Dialog.types";

/** The head of a dialog, holding its DialogTitle and DialogSubtitle, actions such as help on the right, a close button, and anything that belongs below. */
const DialogHeader = ({
  children,
  below,
  compact = false,
  actions,
  close = false,
  closeLabel = "Close",
}: DialogHeaderProps) => (
  <header className={dialogHeadStyles()} data-compact={compact || undefined}>
    <div className="flex items-center justify-between gap-4 [.v-dialog[data-size=cover]_&]:w-full [.v-dialog[data-size=cover]_&]:min-w-0 [.v-dialog[data-size=cover]_&]:items-center [.v-dialog[data-size=cover]_&]:justify-center">
      <div className="flex min-w-0 flex-col [.v-dialog-head[data-compact]_&]:gap-0.5 [.v-dialog[data-size=cover]_&]:w-full [.v-dialog[data-size=cover]_&]:min-w-0 [.v-dialog[data-size=cover]_&]:items-center">
        {children}
      </div>
      {actions === undefined && !close ? null : (
        <div className="flex shrink-0 items-center gap-2">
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
DialogHeader.displayName = "DialogHeader";

export { DialogHeader };
