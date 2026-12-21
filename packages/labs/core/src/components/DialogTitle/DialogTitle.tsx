import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { DialogTitleProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The title of a dialog, which names it for screen readers. */
const DialogTitle = ({ children }: DialogTitleProps) => (
  <BaseDialog.Title className="m-0 truncate text-[24px] font-semibold tracking-[-0.02em] [.v-dialog-head[data-compact]_&]:text-[16px] [.v-dialog-head[data-compact]_&]:tracking-[0] [.v-dialog[data-size=cover]_&]:text-[length:var(--text-2xl)] [.v-dialog[data-size=cover]_&]:text-balance [.v-dialog[data-size=cover]_&]:whitespace-normal">
    {children}
  </BaseDialog.Title>
);
DialogTitle.displayName = 'DialogTitle';

export { DialogTitle };
