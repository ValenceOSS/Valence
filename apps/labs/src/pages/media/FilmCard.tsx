import { Pause, Play } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { RailCard } from '@ValenceLabs/core/components/RailCard/RailCard';
import type { Film } from './Film.types';
import { PosterTile } from './PosterTile';
import { StillTile } from './StillTile';
import { TitleDetails } from './TitleDetails';

const PreviewPause = () => {
  const [paused, setPaused] = useState(false);
  return (
    <Button
      variant="glass"
      size="sm"
      icon={paused ? Play : Pause}
      label={paused ? 'Play preview' : 'Pause preview'}
      tooltip={false}
      onClick={() => setPaused((was) => !was)}
    />
  );
};
PreviewPause.displayName = 'PreviewPause';

const FilmCard = ({
  film,
  shape = 'poster',
  onOpen,
}: {
  film: Film;
  shape?: 'poster' | 'wide' | undefined;
  onOpen?: ((film: Film) => void) | undefined;
}) => (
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
