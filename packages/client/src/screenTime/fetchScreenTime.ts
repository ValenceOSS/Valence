import { readFromServer } from '@ValenceClient/query/readFromServer';
import { ScreenTimeStandingSchema } from '@ValenceContracts/schemas/ScreenTime';
import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';

/**
 * Where the profile watching on this device stands with its screen time today.
 *
 * @returns The standing.
 */
const fetchScreenTime = (): Promise<ScreenTimeStanding> =>
  readFromServer('/api/profiles/screen-time', ScreenTimeStandingSchema);

export { fetchScreenTime };
