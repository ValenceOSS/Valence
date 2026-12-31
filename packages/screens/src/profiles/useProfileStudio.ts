import { useState } from "react";
import { PLAIN_LOOK } from "@ValenceContracts/schemas/ProfileLook";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { say as toast } from "@ValenceLabs/core/components/Toast/say";
import { useKeepFace } from "@ValenceScreens/profiles/useKeepFace";
import type { ProfileDraft } from "@ValenceScreens/components/ProfileStudio/ProfileStudio.types";
import { t } from "@ValenceI18n/t";

/**
 * What ProfileStudio is driven by: the profile's look being dressed up as a draft, whether it
 * differs from what is kept, and keeping it, its picture first, saying when that failed.
 *
 * @param profile - The profile being dressed up, where it has been read.
 * @param onSaved - Told once the draft is kept, so whatever shows the profile can catch up.
 * @returns The draft, a way to change or drop it, what is kept, whether it has changed and is being
 *   saved, a way to start dressing up, and a way to keep it.
 */
const useProfileStudio = (profile: ViewerProfile | null, onSaved: () => void) => {
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const keepFace = useKeepFace();
  const change = useProfileChange();
  const kept = profile?.look ?? PLAIN_LOOK;
  const isChanged =
    draft !== null && (draft.face !== null || JSON.stringify(draft.look) !== JSON.stringify(kept));

  const customise = () => {
    setDraft({ look: kept, face: null });
  };

  const save = async () => {
    if (profile === null || draft === null) {
      return;
    }

    setIsSaving(true);

    const refused = draft.face === null ? null : await keepFace(profile.id, draft.face);
    const isKept = refused === null && (await change({ look: draft.look }));

    setIsSaving(false);

    if (!isKept) {
      failed(refused ?? t("common.thoseChangesWereNotSaved"));

      return;
    }

    toast(t("screens.profileStudio.saved"));
    setDraft({ look: draft.look, face: null });
    onSaved();
  };

  return { draft, setDraft, kept, isChanged, isSaving, customise, save };
};

export { useProfileStudio };
