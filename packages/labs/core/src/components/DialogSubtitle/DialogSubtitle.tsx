import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { DialogSubtitleProps } from '@ValenceLabs/core/components/Dialog/Dialog.types';

/** The line under a dialog's title, which describes it for screen readers. */
const DialogSubtitle = ({ children }: DialogSubtitleProps) => (
  <BaseDialog.Description className="v-dialog-subtitle">{children}</BaseDialog.Description>
);
DialogSubtitle.displayName = 'DialogSubtitle';

export { DialogSubtitle };
