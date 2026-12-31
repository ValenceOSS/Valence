import { lastsAsLong } from "@ValenceServer/chapters/lastsAsLong";

/**
 * Whether chapters kept for something still line up with it, taken as so where its length is not
 * known.
 *
 * @param lastsSeconds - How long it lasts.
 * @param keptSeconds - How long it lasted when they were kept.
 * @returns Whether they do.
 */
const stillFits = (lastsSeconds: number, keptSeconds: number): boolean =>
  lastsSeconds === 0 || lastsAsLong(lastsSeconds, keptSeconds);

export { stillFits };
