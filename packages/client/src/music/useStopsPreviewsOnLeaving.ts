import { useEffect } from 'react';
import { thePreviewPlayer } from '@ValenceClient/music/thePreviewPlayer';

/**
 * Stops whatever preview is playing once the page or dialog that offered it is left, so no preview
 * plays on with nothing left on screen to stop it, carrying on the music it paused.
 */
const useStopsPreviewsOnLeaving = (): void => {
  useEffect(
    () => () => {
      thePreviewPlayer()?.stop();
    },
    [],
  );
};

export { useStopsPreviewsOnLeaving };
