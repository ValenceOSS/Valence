import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileTitlesProps = {
  profile: ViewerProfile;
  accountId?: string;
  effect: 'allow' | 'deny';
  onChanging?: (then: () => void) => void;
};

export type { ProfileTitlesProps };
