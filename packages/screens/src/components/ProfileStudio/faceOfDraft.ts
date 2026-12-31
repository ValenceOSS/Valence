import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ProfileDraft } from "@ValenceScreens/components/ProfileStudio/ProfileStudio.types";

/**
 * The profile as it would look with the picture in a draft, and the file still to be sent for it,
 * so a face can be drawn before anything is kept.
 *
 * @param profile - The profile as kept.
 * @param draft - What it is being changed to.
 * @returns The profile to draw, and the picture waiting to be sent, if any.
 */
const faceOfDraft = (
  profile: ViewerProfile,
  draft: ProfileDraft,
): { profile: ViewerProfile; pending: File | null } =>
  draft.face === null
    ? { profile, pending: null }
    : {
        profile: { ...profile, avatar: draft.face.avatar, colour: draft.face.colour },
        pending: draft.face.photo,
      };

export { faceOfDraft };
