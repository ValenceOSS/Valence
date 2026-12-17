import { Toast } from '@base-ui/react/toast';
import type { ToastManager } from '@base-ui/react/toast';
import type { ToastData } from './Toast.types';

const managers = new Map<string, ToastManager<ToastData>>();

/** The queue of toasts for one toaster, the page's by default, made the first time it's asked for. */
const toastManager = (where = 'page') => {
  const known = managers.get(where);
  if (known !== undefined) return known;
  const made = Toast.createToastManager<ToastData>();
  managers.set(where, made);
  return made;
};

export { toastManager };
