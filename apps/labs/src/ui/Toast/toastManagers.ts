import { Toast } from '@base-ui/react/toast';

const managers = new Map<string, ReturnType<typeof Toast.createToastManager>>();

/** The queue of toasts for one toaster, the page's by default, made the first time it's asked for. */
const toastManager = (where = 'page') => {
  const known = managers.get(where);
  if (known !== undefined) return known;
  const made = Toast.createToastManager();
  managers.set(where, made);
  return made;
};

export { toastManager };
