import type { Notice, ToastData, ToastTone } from "@ValenceLabs/core/components/Toast/Toast.types";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";
import { SHOWN_FOR_MS } from "@ValenceLabs/core/components/Toast/SHOWN_FOR_MS";
import { live } from "@ValenceLabs/core/components/Toast/live";

/** Puts a toast up in the tone given, or changes the one with the same id while it is still up. */
const show = (tone: ToastTone, message: string, notice: Notice = {}) => {
  const stays = notice.staysUntilDismissed === true || tone === "working";
  const counts = notice.countdown !== undefined && notice.countdown !== false && !stays;
  const data: ToastData = {
    tone,
    dismissLabel: notice.dismissLabel ?? "Dismiss",
    ...(notice.tags === undefined ? {} : { tags: notice.tags }),
    ...(notice.action === undefined ? {} : { action: notice.action }),
    ...(notice.compact === true ? { compact: true } : {}),
    ...(counts
      ? {
          countdown: {
            seconds: SHOWN_FOR_MS / 1000,
            lead:
              typeof notice.countdown === "object" ? notice.countdown.lead : "This will close in",
          },
        }
      : {}),
  };
  const manager = toastManager(notice.where);
  const options = {
    title: message,
    description: notice.description,
    type: tone,
    timeout: stays ? 0 : SHOWN_FOR_MS,
    priority: tone === "failed" ? ("high" as const) : ("low" as const),
    data,
  };
  const where = notice.where ?? "page";
  if (notice.id !== undefined && live.get(notice.id) === where) {
    manager.update(notice.id, options);
    return notice.id;
  }
  const id: string = notice.id ?? `toast-${Math.random().toString(36).slice(2)}`;
  manager.add({
    ...options,
    id,
    onRemove: () => {
      live.delete(id);
    },
  });
  live.set(id, where);
  return id;
};

export { show };
