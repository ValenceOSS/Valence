import { useCallback } from 'react';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useHomePreferences } from '@ValenceClient/home/useHomePreferences';
import { leavingOff } from '@ValenceClient/home/leavingOff';
import { notify } from '@ValenceUI/notify';
import { say } from '@ValenceI18n/say';

/**
 * Keeps a genre off this profile's home page and says so, with a button to put it back.
 *
 * @returns What to call with the genre, or null where the server cannot keep it.
 */
const useKeepGenreOffHome = (): ((genre: string) => void) | null => {
  const isOffered = useServerHas('home.leavesOut') === true;
  const { change } = useHomePreferences(isOffered);

  const keep = useCallback(
    (genre: string) => {
      void change(leavingOff('genre', genre, true)).then((isKept) => {
        if (!isKept) {
          notify.failed(say('common.couldNotHideGenreFromHome', { genre }));

          return;
        }

        notify.worked(say('screens.home.useKeepGenreOffHome.genreIsOffYourHomePage', { genre }), {
          countdown: true,
          action: {
            label: say('common.undo'),
            onPress: () => {
              void change(leavingOff('genre', genre, false)).then((isBack) => {
                if (!isBack) {
                  notify.failed(say('common.couldNotSaveYourHomePage'));
                }
              });
            },
          },
        });
      });
    },
    [change],
  );

  return isOffered ? keep : null;
};

export { useKeepGenreOffHome };
