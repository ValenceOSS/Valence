import type { Surface } from "@ValenceSDK/surface/SurfaceSchema";
import type { SurfaceAbility } from "@ValenceContracts/constants/SURFACE_ABILITIES";
import { withSaveButtons } from "@ValenceServer/plugins/surfaces/withSaveButtons";

/**
 * A surface as the asking app can draw it: whole for an app that names switch actions among what it
 * draws, and otherwise with each switch's action on a Save button.
 *
 * @param surface - The surface as the plugin drew it.
 * @param draws - What the app named, comma separated, if it named anything.
 * @returns The surface to send it.
 */
const surfaceForApp = (surface: Surface, draws: string | undefined): Surface =>
  draws?.split(",").includes("toggleActions" satisfies SurfaceAbility) === true
    ? surface
    : withSaveButtons(surface);

export { surfaceForApp };
