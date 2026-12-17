import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Toast } from '@base-ui/react/toast';
import type { ToastRootToastObject } from '@base-ui/react/toast';
import { X } from '@keyline-icons/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { ToastData } from '@ValenceLabs/core/components/Toast/Toast.types';
import { ToastMark } from '@ValenceLabs/core/components/Toast/components/ToastMark/ToastMark';
import { useCountdown } from './useCountdown';

/** One toast, drawn as Valence's notice card: its mark, what happened and a line more, tags, a way to dismiss it, and a footer holding the action and the count down to closing. */
const ToastCard = ({
  toast,
  swipe,
  onAct,
}: {
  toast: ToastRootToastObject<ToastData>;
  swipe: 'right' | 'up';
  onAct: () => void;
}) => {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const data = toast.data;
  const tone = data?.tone ?? 'info';
  const left = useCountdown(data?.countdown?.seconds, el);
  const body = useRef<HTMLDivElement>(null);
  const was = useRef(0);
  useLayoutEffect(() => {
    const box = body.current;
    if (box === null) return;
    const natural = [...box.children].reduce(
      (sum, child) => sum + child.getBoundingClientRect().height,
      0,
    );
    const before = was.current;
    was.current = natural;
    if (
      before === 0 ||
      Math.abs(before - natural) < 1 ||
      box.hasAttribute('data-behind') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const shown = box.getBoundingClientRect().height;
    box.getAnimations().forEach((running) => running.cancel());
    const from = Math.abs(shown - natural) < 1 ? before : shown;
    box.animate([{ height: `${from}px` }, { height: `${natural}px` }], {
      duration: 280,
      easing: 'cubic-bezier(.23,1,.32,1)',
    });
  });
  const dismiss = (
    <Toast.Close
      render={
        <Button
          variant="ghost"
          size="xs"
          shape="pill"
          icon={X}
          label={data?.dismissLabel ?? 'Dismiss'}
          tooltip={false}
          className="v-toast-close"
        />
      }
    />
  );
  const act =
    data?.action === undefined ? null : (
      <Button
        variant="secondary"
        size="xs"
        shape={data.compact ? 'pill' : undefined}
        onClick={() => {
          data.action?.onPress();
          onAct();
        }}
      >
        {data.action.label}
      </Button>
    );
  if (data?.compact) {
    return (
      <Toast.Root
        ref={setEl}
        toast={toast}
        swipeDirection={[swipe, swipe === 'up' ? 'up' : 'down']}
        className="v-toast"
        data-compact=""
        data-tone={tone}
      >
        <Toast.Content className="v-toast-pill">
          <ToastMark key={tone} tone={tone} />
          <p className="v-toast-line">
            <Toast.Title render={<span />} className="v-toast-title" />
            {toast.description === undefined ? null : (
              <span className="v-toast-detail"> · {toast.description}</span>
            )}
          </p>
          {act}
          {dismiss}
        </Toast.Content>
      </Toast.Root>
    );
  }
  const footed = data?.countdown !== undefined || data?.action !== undefined;
  return (
    <Toast.Root
      ref={setEl}
      toast={toast}
      swipeDirection={[swipe, swipe === 'up' ? 'up' : 'down']}
      className="v-toast"
      data-tone={tone}
    >
      <Toast.Content ref={body} className="v-toast-body">
        <div className="v-toast-face">
          <ToastMark key={tone} tone={tone} />
          <div className="v-toast-words">
            <Toast.Title className="v-toast-title" />
            <Toast.Description className="v-toast-detail" />
            {data?.tags === undefined || data.tags.length === 0 ? null : (
              <div className="v-toast-tags">
                {data.tags.map((tag) => (
                  <Badge key={tag} tone="quiet" size="sm" icon={null}>
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          {dismiss}
        </div>
        {footed ? (
          <div className="v-toast-foot">
            {data.countdown === undefined ? (
              <span />
            ) : (
              <p className="v-toast-count">
                {data.countdown.lead}{' '}
                <span data-danger={tone === 'failed' || undefined}>{left}s</span>
              </p>
            )}
            {act}
          </div>
        ) : null}
      </Toast.Content>
    </Toast.Root>
  );
};
ToastCard.displayName = 'ToastCard';

export { ToastCard };
