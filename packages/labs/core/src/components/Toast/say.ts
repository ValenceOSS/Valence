import type { Notice } from "@ValenceLabs/core/components/Toast/Toast.types";
import { show } from "@ValenceLabs/core/components/Toast/show";

/** Tells the viewer something that happened, with no verdict attached. */
const say = (message: string, notice?: Notice) => show("info", message, notice);

export { say };
