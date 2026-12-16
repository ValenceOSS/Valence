import { queryOptions } from '@tanstack/react-query';
import { fetchScreenTime } from '@ValenceClient/screenTime/fetchScreenTime';
import { fetchProfileScreenTime } from '@ValenceClient/screenTime/fetchProfileScreenTime';
import { readAgainAfterMs } from '@ValenceClient/screenTime/readAgainAfterMs';

const SCREEN_TIME = ['screenTime'] as const;

/**
 * Where the profile watching on this device stands with its screen time, kept fresh by the socket
 * as it changes, and read again once a minute while it runs down, or when it next changes where
 * that is sooner, so a time-left readout keeps up and a lock lifts at the end of bedtime.
 *
 * @returns The query.
 */
const mine = () =>
  queryOptions({
    queryKey: [...SCREEN_TIME, 'mine'],
    queryFn: () => fetchScreenTime(),
    refetchInterval: (query) => readAgainAfterMs(query.state.data),
  });

/**
 * A profile's screen-time rules, standing and last week, for its account's owner.
 *
 * @param profileId - The profile.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @returns The query.
 */
const ofProfile = (profileId: string, accountId?: string) =>
  queryOptions({
    queryKey: [...SCREEN_TIME, 'profile', profileId, accountId ?? 'mine'],
    queryFn: () => fetchProfileScreenTime(profileId, accountId),
  });

const screenTimeQueries = { key: SCREEN_TIME, mine, ofProfile };

export { screenTimeQueries };
