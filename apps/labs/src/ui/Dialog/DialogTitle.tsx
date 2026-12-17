import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { DialogTitleProps } from './Dialog.types';

/** The title of a dialog, which names it for screen readers. */
const DialogTitle = ({ children }: DialogTitleProps) => <BaseDialog.Title className="v-dialog-title">{children}</BaseDialog.Title>;
DialogTitle.displayName = 'DialogTitle';

export { DialogTitle };
