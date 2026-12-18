import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { DialogSubtitleProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The line under a dialog's title, which describes it for screen readers. */
const DialogSubtitle = ({ children }: DialogSubtitleProps) => (
  <BaseDialog.Description className="m-0 truncate text-[14px] text-muted [.v-dialog-head[data-compact]_&]:text-[12px] [.v-dialog[data-size=cover]_&]:mt-1.5 [.v-dialog[data-size=cover]_&]:overflow-visible [.v-dialog[data-size=cover]_&]:text-[length:var(--text-md)] [.v-dialog[data-size=cover]_&]:leading-(--leading-normal) [.v-dialog[data-size=cover]_&]:text-pretty [.v-dialog[data-size=cover]_&]:whitespace-normal">
    {children}
  </BaseDialog.Description>
);
DialogSubtitle.displayName = 'DialogSubtitle';

export { DialogSubtitle };
