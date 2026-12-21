import { say } from '@ValenceI18n/say';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

/**
 * Titles the profiles on an account once somebody has signed in to it, by whose account it is, or
 * asks who is watching where it has no owner among them.
 *
 * @param profiles - The profiles on the account.
 * @returns The title.
 */
const sayWhoseProfiles = (profiles: readonly Pick<ViewerProfile, 'name' | 'isOwner'>[]): string => {
  const owner = profiles.find((profile) => profile.isOwner);

  return owner === undefined
    ? say('common.whoIsWatching')
    : say('common.nameSProfiles', { name: owner.name });
};

export { sayWhoseProfiles };
