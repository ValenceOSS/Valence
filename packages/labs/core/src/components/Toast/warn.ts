import type { Notice } from "@ValenceLabs/core/components/Toast/Toast.types";
import { show } from "@ValenceLabs/core/components/Toast/show";

/** Warns the viewer about something they should know before going on. */
const warn = (message: string, notice?: Notice) => show("warning", message, notice);

export { warn };
