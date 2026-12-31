import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { APP_ICON_KEY } from "@ValenceClient/shell/APP_ICON_KEY";
import { AppIconSchema } from "@ValenceClient/shell/AppIconSchema";
import type { AppIcon } from "@ValenceClient/shell/AppIconSchema";

/**
 * Which icon this computer shows Valence with: following the system's light or dark mode, or one
 * chosen outright.
 *
 * @returns What was chosen.
 */
const chosenAppIcon = (): AppIcon => AppIconSchema.parse(platformInUse().store.read(APP_ICON_KEY));

export { chosenAppIcon };
