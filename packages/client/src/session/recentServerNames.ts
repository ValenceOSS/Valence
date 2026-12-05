import { heldServerNames } from '@ValenceClient/session/heldServerNames';

/**
 * What each server used before is called, where it was kept: its name on the network or its brand,
 * or nothing for one called Valence.
 *
 * @returns Each address's name.
 */
const recentServerNames = (): Map<string, string | null> =>
  new Map(Object.entries(heldServerNames()).map(([address, held]) => [address, held.name]));

export { recentServerNames };
