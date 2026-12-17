import { Play } from '@keyline-icons/react/fill';
import { RotateCcw, MoreHorizontal } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import type { Film } from './Film.types';
import { TitleBadges } from './TitleBadges';
import { TitleGenres } from './TitleGenres';
import { TitleMeta } from './TitleMeta';
import './media.css';
import { TitleMenu } from './TitleMenu';

const TitleDetails = ({ film }: { film: Film }) => (
  <div className="mx-preview">
    <h3 className="mx-preview-title">{film.title}</h3>
    <TitleMeta film={film} />
    <TitleBadges film={film} />
    <p className="mx-synopsis" data-clamp="">
      {film.synopsis}
    </p>
    <TitleGenres film={film} />
    <div className="mx-preview-actions">
      <Button variant="primary" size="lg" icon={Play} progress={film.watched}>
        {film.position === undefined ? 'Play' : `Resume from ${film.position}`}
      </Button>
      {film.position === undefined ? null : (
        <Button size="lg" icon={RotateCcw} label="Play from the start" />
      )}
      <Button size="lg" icon={MoreHorizontal} label="More">
        <ButtonMenu>
          <TitleMenu />
        </ButtonMenu>
      </Button>
    </div>
  </div>
);
TitleDetails.displayName = 'TitleDetails';

export { TitleDetails };
