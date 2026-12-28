import { useCallback } from 'react';
import { uploadProfilePhoto } from '@ValenceClient/profiles/fetchProfiles';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { say } from '@ValenceI18n/say';
import type { FaceChoice } from '@ValenceScreens/components/FaceEditor/FaceEditor.types';

/**
 * A way to keep the face somebody chose for the profile watching, photograph and all.
 *
 * @returns The keeping, answering why it was refused or null where it was kept.
 */
const useKeepFace = () => {
  const change = useProfileChange();

  return useCallback(
    async (profileId: string, choice: FaceChoice): Promise<string | null> => {
      const refused =
        choice.photo === null ? null : await uploadProfilePhoto(profileId, choice.photo);

      if (refused !== null) {
        return refused;
      }

      const isKept = await change({
        avatar: choice.avatar,
        colour: choice.colour,
      });

      return isKept ? null : say('common.thoseChangesWereNotSaved');
    },
    [change],
  );
};

export { useKeepFace };
