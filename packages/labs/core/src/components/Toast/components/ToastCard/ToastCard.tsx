import { toastStyles } from "@ValenceLabs/core/components/Toast/toastStyles";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Toast, type ToastRootToastObject } from "@base-ui/react/toast";
import { X } from "@keyline-icons/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { ToastData } from "@ValenceLabs/core/components/Toast/Toast.types";
import { ToastMark } from "@ValenceLabs/core/components/Toast/components/ToastMark/ToastMark";
import { useCountdown } from "@ValenceLabs/core/components/Toast/components/ToastCard/useCountdown";
import { reduced } from "@ValenceLabs/core/animations/reduced";

/** One toast, drawn as Valence's notice card: its mark, what happened and a line more, tags, a way to dismiss it, and a footer holding the action and the count down to closing. */
const ToastCard = ({
  toast,
  swipe,
  onAct,
}: {
  toast: ToastRootToastObject<ToastData>;
  swipe: "right" | "up";
  onAct: () => void;
}) => {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const data = toast.data;
  const tone = data?.tone ?? "info";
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
      box.hasAttribute("data-behind") ||
      reduced()
    )
      return;
    const shown = box.getBoundingClientRect().height;
    box.getAnimations().forEach((running) => running.cancel());
    const from = Math.abs(shown - natural) < 1 ? before : shown;
    box.animate([{ height: `${from}px` }, { height: `${natural}px` }], {
      duration: 280,
      easing: "cubic-bezier(.23,1,.32,1)",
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
          label={data?.dismissLabel ?? "Dismiss"}
          tooltip={false}
          className="[&&.v-btn]:-mt-0.5 [&&.v-btn]:flex-none"
        />
      }
    />
  );
  const act =
    data?.action === undefined ? null : (
      <Button
        variant="secondary"
        size="xs"
        shape={data.compact ? "pill" : undefined}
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
        swipeDirection={[swipe, swipe === "up" ? "up" : "down"]}
        className={toastStyles()}
        data-compact=""
        data-tone={tone}
      >
        <Toast.Content className="v-toast-pill relative isolate flex w-fit min-w-[min(22rem,100%)] max-w-full items-center gap-2.5 [padding:7px_7px_7px_15px] font-sans text-text before:absolute before:inset-0 before:-z-1 before:[border:1px_solid_var(--color-border)] before:[box-shadow:var(--toast-shadow)] before:[transform:scale(var(--frame,1))] before:[transform-origin:var(--origin,bottom_center)] before:[transition:transform_0.45s_var(--ease-drawer)] before:rounded-[999px] before:bg-(--color-raised) [.v-toast[data-tone=failed]_&]:before:[border-color:color-mix(in_oklab,var(--color-error)_35%,var(--color-border))] [&&>*]:[transition:opacity_0.25s_var(--ease-out)] [.v-toast:not([data-expanded])_&[data-behind]>*]:opacity-0 [.v-toast[data-expanded]_&>*]:[transition-delay:0.12s] [.v-toast[data-compact]:has(>.v-toast-pill[data-behind])_&]:h-full">
          <ToastMark key={tone} tone={tone} />
          <p className="v-toast-line m-0 min-w-0 flex-1 text-[13px] leading-[20px] wrap-anywhere">
            <Toast.Title
              render={<span />}
              className="m-0 text-[14px] leading-[20px] font-medium wrap-anywhere [.v-toast-line_&]:text-[13px]"
            />
            {toast.description === undefined ? null : (
              <span className="m-0 text-[13px] leading-[1.4] wrap-anywhere text-muted [&&]:empty:hidden [.v-toast-line_&]:text-[13px]">
                {" "}
                · {toast.description}
              </span>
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
      swipeDirection={[swipe, swipe === "up" ? "up" : "down"]}
      className={toastStyles()}
      data-tone={tone}
    >
      <Toast.Content
        ref={body}
        className="v-toast-body flex size-full min-h-0 flex-col overflow-hidden font-sans text-text [transition:opacity_0.25s_var(--ease-out)] *:shrink-0 [.v-toast:not([data-expanded])_&[data-behind]]:opacity-0 [.v-toast[data-expanded]_&]:[transition-delay:0.12s]"
      >
        <div className="relative flex items-start gap-3 rounded-(--r) bg-(--color-raised) [padding:12px_8px_12px_14px] [box-shadow:inset_0_0_0_1px_var(--color-border)]">
          <ToastMark key={tone} tone={tone} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Toast.Title className="m-0 text-[14px] leading-[20px] font-medium wrap-anywhere [.v-toast-line_&]:text-[13px]" />
            <Toast.Description className="m-0 text-[13px] leading-[1.4] wrap-anywhere text-muted [&&]:empty:hidden [.v-toast-line_&]:text-[13px]" />
            {data?.tags === undefined || data.tags.length === 0 ? null : (
              <div className="mt-2 flex flex-wrap gap-1.5">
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
          <div className="flex min-h-10 items-center justify-between gap-3 [padding:2px_2px_0_12px] text-[13px]">
            {data.countdown === undefined ? (
              <span />
            ) : (
              <p className="m-0 text-muted [&_span]:text-text [&_span]:tabular-nums [&_span[data-danger]]:text-(--color-error)">
                {data.countdown.lead}{" "}
                <span data-danger={tone === "failed" || undefined}>{left}s</span>
              </p>
            )}
            {act}
          </div>
        ) : null}
      </Toast.Content>
    </Toast.Root>
  );
};
ToastCard.displayName = "ToastCard";

export { ToastCard };
