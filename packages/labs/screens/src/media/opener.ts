import type { MouseEvent } from 'react';
import type { Film } from '@ValenceLabs/screens/media/Film.types';

/** A click handler that opens the film in place of following its link, or nothing where there is nowhere to open it. */
const opener = (film: Film, onOpen: ((film: Film) => void) | undefined) =>
  onOpen === undefined
    ? undefined
    : (event: MouseEvent) => {
        event.preventDefault();
        onOpen(film);
      };

export { opener };
