import type { Notice, ToastData, ToastTone } from './Toast.types';
import { toastManager } from './toastManagers';

const SHOWN_FOR_MS = 5000;
const live = new Set<string>();

const show = (tone: ToastTone, message: string, notice: Notice = {}) => {
  const stays = notice.staysUntilDismissed === true || tone === 'working';
  const counts = notice.countdown !== undefined && notice.countdown !== false && !stays;
  const data: ToastData = {
    tone,
    dismissLabel: notice.dismissLabel ?? 'Dismiss',
    ...(notice.tags === undefined ? {} : { tags: notice.tags }),
    ...(notice.action === undefined ? {} : { action: notice.action }),
    ...(notice.compact === true ? { compact: true } : {}),
    ...(counts
      ? {
          countdown: {
            seconds: SHOWN_FOR_MS / 1000,
            lead:
              typeof notice.countdown === 'object' ? notice.countdown.lead : 'This will close in',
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
    priority: tone === 'failed' ? ('high' as const) : ('low' as const),
    data,
  };
  if (notice.id !== undefined && live.has(notice.id)) {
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
  live.add(id);
  return id;
};

/** Tells the viewer something that happened, with no verdict attached. */
const say = (message: string, notice?: Notice) => show('info', message, notice);

/** Tells the viewer that what they asked for worked. */
const worked = (message: string, notice?: Notice) => show('worked', message, notice);

/** Tells the viewer that what they asked for didn't work, in their terms rather than the server's. */
const failed = (message: string, notice?: Notice) => show('failed', message, notice);

/** Warns the viewer about something they should know before going on. */
const warn = (message: string, notice?: Notice) => show('warning', message, notice);

/** Tells the viewer something is under way and will finish on its own. */
const working = (message: string, notice?: Notice) => show('working', message, notice);

/** Says something is under way while it runs, then turns the same toast into how it went. */
const during = async <Value>(
  message: string,
  task: Promise<Value>,
  outcome: (value: Value) => { worked: string } | { failed: string },
  notice?: Notice,
): Promise<Value> => {
  const id = working(message, notice);
  const where = notice?.where === undefined ? {} : { where: notice.where };
  try {
    const value = await task;
    const said = outcome(value);
    if ('worked' in said) worked(said.worked, { id, ...where });
    else failed(said.failed, { id, ...where });
    return value;
  } catch (error) {
    failed(error instanceof Error ? error.message : message, { id, ...where });
    throw error;
  }
};

/** Takes a toast away, or every toast when no id is given. */
const dismiss = (id?: string, where?: string) => toastManager(where).close(id);

export { dismiss, during, failed, say, warn, worked, working };
