import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileScreenTimeDialogProps = {
  profile: ViewerProfile | null;
  accountId?: string;
  onClose: () => void;
};

export type { ProfileScreenTimeDialogProps };
