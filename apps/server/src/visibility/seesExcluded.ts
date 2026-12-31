import type { Viewer } from "@ValenceServer/visibility/Viewer";

/**
 * Whether somebody may still reach an excluded item by its address, as the admin area does.
 *
 * @param viewer - Who is asking.
 * @returns True for an administrator and for the server itself.
 */
const seesExcluded = (viewer: Viewer): boolean =>
  viewer.kind === "server" || (viewer.kind === "account" && viewer.isAdministrator);

export { seesExcluded };
