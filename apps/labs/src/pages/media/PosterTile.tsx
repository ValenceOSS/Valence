import { Link } from '@ValenceLabs/core/components/Link/Link';
import type { Film } from './Film.types';
import './media.css';
import { opener } from './opener';

type TileProps = { film: Film; onOpen?: ((film: Film) => void) | undefined };

const PosterTile = ({
  film,
  caption = true,
  onOpen,
}: TileProps & { caption?: boolean | undefined }) => (
  <Link
    look="bare"
    className="mx-tile"
    href="#/screen-title"
    aria-label={`${film.title}, ${film.year}`}
    onClick={opener(film, onOpen)}
  >
    <span className="mx-poster" data-rest="">
      <img src={film.poster} alt="" loading="lazy" />
    </span>
    {caption ? (
      <span className="mx-tile-text" aria-hidden="true">
        <b>{film.title}</b>
        <span>{film.year}</span>
      </span>
    ) : null}
  </Link>
);
PosterTile.displayName = 'PosterTile';

export { PosterTile };
