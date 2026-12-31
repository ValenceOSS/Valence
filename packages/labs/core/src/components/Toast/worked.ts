import type { Notice } from "@ValenceLabs/core/components/Toast/Toast.types";
import { show } from "@ValenceLabs/core/components/Toast/show";

/** Tells the viewer that what they asked for worked. */
const worked = (message: string, notice?: Notice) => show("worked", message, notice);

export { worked };
