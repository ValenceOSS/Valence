import type { ProfileLook } from '@ValenceContracts/schemas/ProfileLook';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { FaceChoice } from '@ValenceScreens/components/FaceEditor/FaceEditor.types';

type ProfileDraft = {
  look: ProfileLook;
  face: FaceChoice | null;
};

type ProfileStudioProps = {
  profile: ViewerProfile;
  draft: ProfileDraft;
  onDraft: (draft: ProfileDraft) => void;
  isChanged: boolean;
  isSaving: boolean;
  onSave: () => void;
  onReset: () => void;
  onBack: () => void;
};

export type { ProfileDraft, ProfileStudioProps };
