import { Star } from '@keyline-icons/react/fill';
import { AgeRating } from '@ValenceLabs/core/components/AgeRating/AgeRating';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import type { Film } from './films';
import './media.css';

const TitleMeta = ({ film }: { film: Film }) => (
  <p className="mx-meta">
    <Star className="mx-meta-star" aria-hidden="true" />
    <span>{film.score.toFixed(1)}</span>
    <span aria-hidden="true">·</span>
    <span>{film.year}</span>
    <span aria-hidden="true">·</span>
    <span>{film.runtime}</span>
    <span aria-hidden="true">·</span>
    <span>{film.size}</span>
  </p>
);

const TitleBadges = ({ film, size = 'sm' }: { film: Film; size?: 'sm' | 'md' | undefined }) => (
  <div className="mx-badges">
    <AgeRating rating={film.rating} size={size === 'sm' ? 'md' : 'lg'} />
    {film.quality.map((q) => (
      <Badge key={q} tone="outline" size={size}>
        {q}
      </Badge>
    ))}
  </div>
);

const TitleGenres = ({ film }: { film: Film }) => (
  <div className="mx-genres">
    {film.genres.map((g) => (
      <Badge key={g} size="md">
        {g}
      </Badge>
    ))}
  </div>
);

export { TitleBadges, TitleGenres, TitleMeta };
