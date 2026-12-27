import { useCallback } from 'react';
import { failed } from '@ValenceLabs/core/components/Toast/failed';
import { dismiss } from '@ValenceLabs/core/components/Toast/dismiss';
import { say as toast } from '@ValenceLabs/core/components/Toast/say';
import { working } from '@ValenceLabs/core/components/Toast/working';
import { findByName } from '@ValenceClient/music/findByName';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { AskedByName } from '@ValenceClient/music/findByName';
import { say } from '@ValenceI18n/say';

const SAID_FINDING_AFTER_MS = 500;

/**
 * A way to open an artist or an album known only by its name, as a playlist of songs from
 * elsewhere names them: it is looked for once pressed, and opens the library's own page or the
 * page for asking for it, its artist with a word of why where the album is not found, and a word
 * of that where nothing is. A notice says it is being looked for while that takes a moment.
 *
 * @returns The way to open one.
 */
const useOpenByName = (): ((asked: AskedByName) => void) => {
  const { open } = useMusicNavigation();
  const { go } = usePlace();

  return useCallback(
    (asked: AskedByName) => {
      const name = asked.kind === 'album' ? asked.album : asked.artist;
      const id = `finding-${asked.kind}-${name}`;
      const saying = setTimeout(() => {
        working(say('screens.openByName.finding', { name }), { id });
      }, SAID_FINDING_AFTER_MS);

      void findByName(asked).then((found) => {
        clearTimeout(saying);
        dismiss(id);

        if (found === null) {
          failed(say('screens.openByName.couldNotFind', { name }));

          return;
        }

        if (found.isArtistInstead) {
          toast(say('screens.openByName.artistInstead', { album: name, artist: asked.artist }));
        }

        if ('view' in found.place) {
          open(found.place.view);
        } else {
          go({ asking: `${found.place.ask.kind}:${found.place.ask.id}` });
        }
      });
    },
    [open, go],
  );
};

export { useOpenByName };
