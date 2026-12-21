import { RailCard } from '@ValenceLabs/core/components/RailCard/RailCard';
import type { Film } from '@ValenceLabs/screens/media/Film.types';
import { PosterTile } from '@ValenceLabs/screens/media/PosterTile';
import { PreviewPause } from '@ValenceLabs/screens/media/PreviewPause';
import { StillTile } from '@ValenceLabs/screens/media/StillTile';
import { TitleDetails } from '@ValenceLabs/screens/media/TitleDetails';

type FilmCardProps = {
  film: Film;
  shape?: 'poster' | 'wide' | undefined;
  onOpen?: ((film: Film) => void) | undefined;
};

const FilmCard = ({ film, shape = 'poster', onOpen }: FilmCardProps) => (
  <RailCard
    picture={film.backdrop}
    pictureActions={<PreviewPause />}
    details={<TitleDetails film={film} />}
  >
    {shape === 'poster' ? (
      <PosterTile film={film} onOpen={onOpen} />
    ) : (
      <StillTile film={film} onOpen={onOpen} />
    )}
  </RailCard>
);
FilmCard.displayName = 'FilmCard';

export { FilmCard };
