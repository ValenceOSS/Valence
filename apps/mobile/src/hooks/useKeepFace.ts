import { useState } from "react";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";
import type { AFaceChoice } from "@ValenceMobile/components/AFaceEditor/AFaceEditor.types";
import type { KeepingAFace } from "@ValenceMobile/hooks/useKeepFace.types";
import { sendAPhoto } from "@ValenceMobile/platform/sendAPhoto";
import { t } from "@ValenceI18n/t";

/**
 * Keeps a picture and colour chosen in the editor for the profile watching, sending its photo first
 * where it is one.
 *
 * @param onRefused - Told why it was not kept, or null as another try begins.
 * @returns The way to keep one, telling whether it was kept, with the photo to show meanwhile and
 *   whether it is still being sent.
 */
const useKeepFace = (onRefused: (why: string | null) => void): KeepingAFace => {
  const change = useProfileChange();
  const [picked, setPicked] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const keepFace = async (profileId: string, choice: AFaceChoice): Promise<boolean> => {
    onRefused(null);

    if (choice.file !== null) {
      setPicked(choice.file);
      setIsSending(true);

      const turnedDown = await sendAPhoto(`/api/profiles/${profileId}/photo`, choice.file);

      if (turnedDown !== null) {
        setIsSending(false);
        setPicked(null);
        onRefused(turnedDown);

        return false;
      }
    }

    const isKept = await change({ avatar: choice.avatar, colour: choice.colour });

    setIsSending(false);
    setPicked(null);

    if (!isKept) {
      onRefused(t("common.thoseChangesWereNotSaved"));
    }

    return isKept;
  };

  return { keepFace, picked, isSending };
};

export { useKeepFace };
