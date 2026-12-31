import type { Notice } from "@ValenceLabs/core/components/Toast/Toast.types";
import { show } from "@ValenceLabs/core/components/Toast/show";

/** Tells the viewer that what they asked for didn't work, in their terms rather than the server's. */
const failed = (message: string, notice?: Notice) => show("failed", message, notice);

export { failed };
