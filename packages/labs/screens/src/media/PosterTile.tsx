import { say } from '@ValenceI18n/say';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import type { Film } from '@ValenceLabs/screens/media/Film.types';
import { opener } from '@ValenceLabs/screens/media/opener';
import './media.css';

type PosterTileProps = {
  film: Film;
  caption?: boolean | undefined;
  onOpen?: ((film: Film) => void) | undefined;
};

const PosterTile = ({ film, caption = true, onOpen }: PosterTileProps) => (
  <Link
    look="bare"
    className="mx-tile"
    href={film.href}
    aria-label={say('phone.theVideoRemote.aRemoteChoice.labelValue', {
      label: film.title,
      value: film.year,
    })}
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
