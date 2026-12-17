import { Pause, Play } from '@keyline-icons/react/fill';
import { RotateCcw, MoreHorizontal } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { PreviewCardStill } from '@ValenceLabs/core/components/PreviewCardStill/PreviewCardStill';
import type { Film } from './films';
import { TitleBadges, TitleGenres, TitleMeta } from './TitleFacts';
import './media.css';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

const TitleMenu = () => (
  <>
    <DropdownItem>Mark as watched</DropdownItem>
    <DropdownItem>Add to playlist</DropdownItem>
    <DropdownItem>Download</DropdownItem>
    <Separator inset="menu" />
    <DropdownItem>Fix match</DropdownItem>
  </>
);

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

const TitlePreview = ({ film }: { film: Film }) => (
  <>
    <PreviewCardStill src={film.backdrop}>
      <Button variant="glass" size="sm" icon={Pause} label="Pause preview" />
    </PreviewCardStill>
    <TitleDetails film={film} />
  </>
);

export { TitleDetails, TitleMenu, TitlePreview };
