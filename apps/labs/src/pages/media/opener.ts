import type { MouseEvent } from 'react';
import type { Film } from './Film.types';
import './media.css';

type TileProps = { film: Film; onOpen?: ((film: Film) => void) | undefined };

const opener = (film: Film, onOpen: TileProps['onOpen']) =>
  onOpen === undefined
    ? undefined
    : (event: MouseEvent) => {
        event.preventDefault();
        onOpen(film);
      };

export { opener };
