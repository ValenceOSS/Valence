import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileTitlesDialogProps = {
  profile: ViewerProfile | null;
  effect: 'allow' | 'deny';
  accountId?: string;
  onChanging?: (then: () => void) => void;
  onClose: () => void;
};

export type { ProfileTitlesDialogProps };
