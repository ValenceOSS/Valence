import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { t } from '@ValenceI18n/t';

/**
 * What a profile is, in the words its row says under its name: a child or an adult, then the
 * owner, a PIN and no requests where they apply.
 *
 * @param profile - The profile.
 * @returns The words, in that order.
 */
const marksOf = (profile: ViewerProfile): string[] => [
  t(profile.isKids ? 'screens.householdProfiles.child' : 'screens.householdProfiles.adult'),
  ...(profile.isOwner ? [t('screens.householdProfiles.owner')] : []),
  ...(profile.hasPin ? [t('screens.whoIsWatching.pin')] : []),
  ...(profile.isOwner || profile.mayRequest ? [] : [t('screens.householdProfiles.noRequests')]),
];

export { marksOf };
