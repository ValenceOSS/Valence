import { toastManager } from './toastManager';

/** Takes a toast away, or every toast when no id is given. */
const dismiss = (id?: string, where?: string) => toastManager(where).close(id);

export { dismiss };
