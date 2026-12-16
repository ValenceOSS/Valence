import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type SwitchProfileDialogProps = {
  profile: ViewerProfile | null;
  onClose: () => void;
};

export type { SwitchProfileDialogProps };
