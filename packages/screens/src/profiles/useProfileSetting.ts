import { useCallback } from 'react';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import { say } from '@ValenceI18n/say';

/**
 * A way to change a setting of the profile watching from a control, saying so where it was not kept.
 *
 * @param onKept - Told when a change was kept.
 * @returns The change.
 */
const useProfileSetting = (onKept?: () => void) => {
  const change = useProfileChange();

  return useCallback(
    (part: ProfileChange) => {
      void change(part).then((isKept) => {
        if (isKept) {
          onKept?.();
        } else {
          failed(say('common.thoseChangesWereNotSaved'));
        }
      });
    },
    [change, onKept],
  );
};

export { useProfileSetting };
