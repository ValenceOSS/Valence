import { CircleCheck, CircleX, Info, TriangleAlert } from '@keyline-icons/react/fill';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import type { ToastTone } from '@ValenceLabs/core/components/Toast/Toast.types';

/** The mark at the start of a toast: a turning ring while work is under way, which settles into a tick or a cross when it's done. */
const ToastMark = ({ tone }: { tone: ToastTone }) => {
  switch (tone) {
    case 'working':
      return (
        <span className="v-toast-mark v-toast-spin" data-tone={tone} aria-hidden="true">
          <Spinner label="Working" />
        </span>
      );
    case 'worked':
      return <CircleCheck className="v-toast-mark" data-tone={tone} aria-hidden="true" />;
    case 'failed':
      return <CircleX className="v-toast-mark" data-tone={tone} aria-hidden="true" />;
    case 'warning':
      return <TriangleAlert className="v-toast-mark" data-tone={tone} aria-hidden="true" />;
    case 'info':
      return <Info className="v-toast-mark" data-tone={tone} aria-hidden="true" />;
  }
};
ToastMark.displayName = 'ToastMark';

export { ToastMark };
