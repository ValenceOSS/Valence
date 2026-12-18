import {
  Bell,
  Compass,
  Dice5,
  Download,
  Film,
  Headphones,
  Home,
  Maximize2,
  Search,
  Tv,
} from '@keyline-icons/react';
import {
  Compass as CompassFill,
  Film as FilmFill,
  Headphones as HeadphonesFill,
  Home as HomeFill,
  Tv as TvFill,
} from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { TabNav } from '@ValenceLabs/core/components/TabNav/TabNav';
import { TooltipGroup } from '@ValenceLabs/core/components/TooltipGroup/TooltipGroup';
import { PROFILE } from './PROFILE';
import './media.css';

const PLACES = [
  { value: 'home', label: 'Home', href: '#/screen-home', icon: Home, activeIcon: HomeFill },
  { value: 'shows', label: 'Shows', href: '#/screen-home', icon: Tv, activeIcon: TvFill },
  { value: 'films', label: 'Films', href: '#/screen-title', icon: Film, activeIcon: FilmFill },
  {
    value: 'audio',
    label: 'Audio',
    href: '#/screen-home',
    icon: Headphones,
    activeIcon: HeadphonesFill,
  },
  {
    value: 'discover',
    label: 'Discover',
    href: '#/screen-home',
    icon: Compass,
    activeIcon: CompassFill,
  },
];

const AppHeader = ({ place }: { place: string }) => {
  const [at, setAt] = useState(place);
  return (
    <header className="mx-header">
      <span className="mx-brand">Valence</span>
      <TabNav label="Places" items={PLACES} value={at} onNavigate={setAt} className="mx-places" />
      <div className="mx-header-end">
        <TooltipGroup side="bottom">
          <div className="mx-dock" role="toolbar" aria-label="Quick actions">
            <Button
              variant="ghost"
              shape="pill"
              icon={Download}
              label="Downloads"
              count={2}
              countLabel="2 downloading"
            />
            <Button variant="ghost" shape="pill" icon={Search} label="Search" shortcut="/" />
            <Button variant="ghost" shape="pill" icon={Dice5} label="Surprise me" />
            <Button variant="ghost" shape="pill" icon={Maximize2} label="Full screen" />
            <Button
              variant="ghost"
              shape="pill"
              icon={Bell}
              label="Notifications"
              count={14}
              countMax={9}
              countLabel="14 unread"
            />
          </div>
        </TooltipGroup>
        <Button shape="pill" avatar={PROFILE}>
          {PROFILE.name}
        </Button>
      </div>
    </header>
  );
};
AppHeader.displayName = 'AppHeader';

export { AppHeader };
