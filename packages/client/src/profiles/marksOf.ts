import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';

/**
 * What a profile is, in the words its row says under its name: a child or an adult, then the
 * owner, a PIN and no requests where they apply.
 *
 * @param profile - The profile.
 * @returns The words, in that order.
 */
const marksOf = (profile: ViewerProfile): string[] => [
  say(profile.isKids ? 'screens.householdProfiles.child' : 'screens.householdProfiles.adult'),
  ...(profile.isOwner ? [say('screens.householdProfiles.owner')] : []),
  ...(profile.hasPin ? [say('screens.whoIsWatching.pin')] : []),
  ...(profile.isOwner || profile.mayRequest ? [] : [say('screens.householdProfiles.noRequests')]),
];

export { marksOf };
