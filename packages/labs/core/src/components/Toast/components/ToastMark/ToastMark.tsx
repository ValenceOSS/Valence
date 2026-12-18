import { CircleCheck, CircleX, Info, TriangleAlert } from '@keyline-icons/react/fill';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import type { ToastTone } from '@ValenceLabs/core/components/Toast/Toast.types';

/** The mark at the start of a toast: a turning ring while work is under way, which settles into a tick or a cross when it's done. */
const ToastMark = ({ tone }: { tone: ToastTone }) => {
  switch (tone) {
    case 'working':
      return (
        <span
          className="size-5 flex-none animate-[v-toast-mark_0.3s_var(--ease-out)] [.v-toast-pill_&]:size-4 inline-flex text-muted [&_.v-spinner]:[--size:100%]"
          data-tone={tone}
          aria-hidden="true"
        >
          <Spinner label="Working" />
        </span>
      );
    case 'worked':
      return (
        <CircleCheck
          className="size-5 flex-none animate-[v-toast-mark_0.3s_var(--ease-out)] [.v-toast-pill_&]:size-4 text-(--color-success)"
          data-tone={tone}
          aria-hidden="true"
        />
      );
    case 'failed':
      return (
        <CircleX
          className="size-5 flex-none animate-[v-toast-mark_0.3s_var(--ease-out)] [.v-toast-pill_&]:size-4 text-(--color-error)"
          data-tone={tone}
          aria-hidden="true"
        />
      );
    case 'warning':
      return (
        <TriangleAlert
          className="size-5 flex-none animate-[v-toast-mark_0.3s_var(--ease-out)] [.v-toast-pill_&]:size-4 text-(--color-warning)"
          data-tone={tone}
          aria-hidden="true"
        />
      );
    case 'info':
      return (
        <Info
          className="size-5 flex-none animate-[v-toast-mark_0.3s_var(--ease-out)] [.v-toast-pill_&]:size-4 text-muted"
          data-tone={tone}
          aria-hidden="true"
        />
      );
  }
};
ToastMark.displayName = 'ToastMark';

export { ToastMark };
