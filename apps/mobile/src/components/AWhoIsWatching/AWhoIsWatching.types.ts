import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type AWhoIsWatchingProps = {
  profiles: readonly ViewerProfile[];
  onChosen: () => void;
  onSignOut: () => void;
};

export type { AWhoIsWatchingProps };
