import type { MouseEvent } from 'react';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import type { Film } from './films';
import './media.css';

type TileProps = { film: Film; onOpen?: ((film: Film) => void) | undefined };

const opener = (film: Film, onOpen: TileProps['onOpen']) =>
  onOpen === undefined
    ? undefined
    : (event: MouseEvent) => {
        event.preventDefault();
        onOpen(film);
      };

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

export { PosterTile, StillTile };
