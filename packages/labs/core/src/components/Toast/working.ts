import type { Notice } from "@ValenceLabs/core/components/Toast/Toast.types";
import { show } from "@ValenceLabs/core/components/Toast/show";

/** Tells the viewer something is under way and will finish on its own. */
const working = (message: string, notice?: Notice) => show("working", message, notice);

export { working };
