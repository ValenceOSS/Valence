import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type KeptFaceEditorProps = {
  profile: ViewerProfile;
  isOpen: boolean;
  onClose: () => void;
  onSending: (photo: File | null) => void;
  onKept?: (() => void) | undefined;
};

export type { KeptFaceEditorProps };
