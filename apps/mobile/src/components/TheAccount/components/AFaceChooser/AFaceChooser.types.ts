import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { ARectOnScreen } from '@ValenceMobile/carrying/makeTheCarried.types';

type AFaceChooserProps = {
  profile: ViewerProfile;
  from: ARectOnScreen | null;
  onLand: () => void;
  onClose: () => void;
  onMore: () => void;
};

export type { AFaceChooserProps };
