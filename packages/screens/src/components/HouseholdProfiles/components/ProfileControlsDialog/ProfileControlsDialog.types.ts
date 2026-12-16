import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileControlsDialogProps = {
  profile: ViewerProfile | null;
  accountId?: string;
  onScreenTime: (profile: ViewerProfile) => void;
  onTitles: (profile: ViewerProfile, effect: 'allow' | 'deny') => void;
  onChanging?: (then: () => void) => void;
  onClose: () => void;
};

export type { ProfileControlsDialogProps };
