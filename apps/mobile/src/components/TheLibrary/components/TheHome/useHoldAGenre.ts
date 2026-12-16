import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { useWatchingMay } from '@ValenceClient/profiles/useWatchingMay';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { showActionSheet } from '@ValenceMobile/platform/showActionSheet';
import { say } from '@ValenceI18n/say';

/**
 * Offers to keep the genre a home row is drawn from off the home page when its name is held down,
 * which takes the row away as the rows are read again.
 *
 * @returns What to call with the genre held, or null where the server cannot leave genres off home
 *   or the profile watching may not change its settings.
 */
const useHoldAGenre = (): ((genre: string) => void) | null => {
  const mayChangeSettings = useWatchingMay('mayChangeSettings');
  const canLeaveOut = useServerHas('home.leavesOut') === true && mayChangeSettings;
  const { change } = useHomePreferences(canLeaveOut);

  const hold = useCallback(
    (genre: string) => {
      showActionSheet(
        {
          title: genre,
          options: [say('common.hideGenreFromHome', { genre }), say('common.cancel')],
          cancelButtonIndex: 1,
        },
        (picked) => {
          if (picked !== 0) {
            return;
          }

          void change(leavingOff('genre', genre, true)).then((isKept) => {
            if (!isKept) {
              Alert.alert(say('common.couldNotHideGenreFromHome', { genre }));
            }
          });
        },
      );
    },
    [change],
  );

  return canLeaveOut ? hold : null;
};

export { useHoldAGenre };
