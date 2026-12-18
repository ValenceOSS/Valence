import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import type { Film } from './Film.types';
import './media.css';
import { opener } from './opener';

type TileProps = { film: Film; onOpen?: ((film: Film) => void) | undefined };

const StillTile = ({ film, onOpen }: TileProps) => (
  <Link
    look="bare"
    className="mx-tile"
    href="#/screen-title"
    aria-label={`${film.title}, ${film.left ?? ''}`}
    onClick={opener(film, onOpen)}
  >
    <span className="mx-still" data-rest="">
      <img src={film.backdrop} alt="" loading="lazy" />
      {film.watched === undefined ? null : (
        <span className="mx-still-progress">
          <Progress label="Watched" value={film.watched} thin full />
        </span>
      )}
    </span>
    <span className="mx-tile-text" aria-hidden="true">
      <b>{film.title}</b>
      <span>{film.left}</span>
    </span>
  </Link>
);
StillTile.displayName = 'StillTile';

export { StillTile };
