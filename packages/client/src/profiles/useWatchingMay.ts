import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import type { ProfileControls } from '@ValenceContracts/schemas/ProfileControls';

/**
 * Whether the profile watching on this device may do something the owner can keep from it —
 * yes, until the profile is read, since the server refuses whatever it may not.
 *
 * @param control - Which of the owner's controls to read.
 * @returns Whether it may.
 */
const useWatchingMay = (
  control: 'mayRequest' | 'mayJoinParties' | 'mayChangeSettings',
): ProfileControls[typeof control] => {
  const asked = useQuery(profileQueries.watching());

  return asked.data?.[control] ?? true;
};

export { useWatchingMay };
