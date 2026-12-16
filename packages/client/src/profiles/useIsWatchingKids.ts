import { useQuery } from '@tanstack/react-query';
import { profileQueries } from '@ValenceClient/query/profileQueries';

/**
 * Whether the profile watching on this device is a kids’ profile — no, until the profile is read,
 * since the server keeps everything a kids’ profile may not see away from it whatever the client
 * draws.
 *
 * @returns Whether a kids’ profile is watching.
 */
const useIsWatchingKids = (): boolean => {
  const asked = useQuery(profileQueries.watching());

  return asked.data?.isKids ?? false;
};

export { useIsWatchingKids };
