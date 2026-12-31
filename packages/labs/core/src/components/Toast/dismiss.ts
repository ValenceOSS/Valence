import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";

/** Takes a toast away, or every toast when no id is given. */
const dismiss = (id?: string, where?: string) => toastManager(where).close(id);

export { dismiss };
