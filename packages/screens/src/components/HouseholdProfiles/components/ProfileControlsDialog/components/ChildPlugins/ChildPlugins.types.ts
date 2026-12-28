import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ChildPluginsProps = {
  profile: Pick<ViewerProfile, 'id' | 'name'>;
  accountId?: string | undefined;
  onChanging: (then: () => void) => void;
};

export type { ChildPluginsProps };
