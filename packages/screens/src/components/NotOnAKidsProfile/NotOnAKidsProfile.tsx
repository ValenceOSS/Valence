import { Stroller as StrollerIcon } from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { say } from '@ValenceI18n/say';

/**
 * What a kids' profile sees in place of a page that is kept from it, such as live TV, podcasts or a
 * shelf of books nobody has allowed it: one calm line rather than an error or an empty library.
 */
const NotOnAKidsProfile = () => (
  <EmptyState
    size="page"
    icon={StrollerIcon}
    title={say('error.profiles.notOnAKidsProfile')}
    className="flex-1"
  />
);

NotOnAKidsProfile.displayName = 'NotOnAKidsProfile';

export { NotOnAKidsProfile };
