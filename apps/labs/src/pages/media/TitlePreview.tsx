import { Pause } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { PreviewCardStill } from '@ValenceLabs/core/components/PreviewCardStill/PreviewCardStill';
import type { Film } from './Film.types';
import './media.css';
import { TitleDetails } from './TitleDetails';

const TitlePreview = ({ film }: { film: Film }) => (
  <>
    <PreviewCardStill src={film.backdrop}>
      <Button variant="glass" size="sm" icon={Pause} label="Pause preview" />
    </PreviewCardStill>
    <TitleDetails film={film} />
  </>
);
TitlePreview.displayName = 'TitlePreview';

export { TitlePreview };
