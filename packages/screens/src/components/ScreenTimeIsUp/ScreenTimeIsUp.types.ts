import type { ScreenTimeStanding } from '@ValenceContracts/schemas/ScreenTime';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ScreenTimeIsUpProps = {
  standing: ScreenTimeStanding;
  watcher: ViewerProfile | null;
  onSwitchProfile: () => void;
};

export type { ScreenTimeIsUpProps };
