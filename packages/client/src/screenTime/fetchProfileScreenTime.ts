import { readFromServer } from '@ValenceClient/query/readFromServer';
import { profilesAddress } from '@ValenceClient/profiles/profilesAddress';
import { ProfileScreenTimeSchema } from '@ValenceContracts/schemas/ScreenTime';
import type { ProfileScreenTime } from '@ValenceContracts/schemas/ScreenTime';

/**
 * A profile's screen-time rules, where it stands today and its last week, for its account's owner.
 *
 * @param profileId - The profile.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @returns Its screen time.
 */
const fetchProfileScreenTime = (
  profileId: string,
  accountId?: string,
): Promise<ProfileScreenTime> =>
  readFromServer(
    `${profilesAddress(accountId)}/${encodeURIComponent(profileId)}/screen-time`,
    ProfileScreenTimeSchema,
  );

export { fetchProfileScreenTime };
