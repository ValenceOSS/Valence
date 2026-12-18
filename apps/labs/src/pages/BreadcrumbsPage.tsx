import { Folder, HardDrive, Home, SlidersHorizontal } from '@keyline-icons/react';
import {
  Folder as FolderFill,
  HardDrive as HardDriveFill,
  Home as HomeFill,
  SlidersHorizontal as SlidersFill,
} from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Breadcrumbs } from '@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs';
import type { Crumb } from '@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs.types';

const PATH: readonly Crumb[] = [
  { value: '/', label: 'Media', icon: HardDrive, activeIcon: HardDriveFill },
  { value: '/films', label: 'films', icon: Folder, activeIcon: FolderFill },
  { value: '/films/sci-fi', label: 'sci-fi', icon: Folder, activeIcon: FolderFill },
  { value: '/films/sci-fi/villeneuve', label: 'villeneuve', icon: Folder, activeIcon: FolderFill },
  {
    value: '/films/sci-fi/villeneuve/arrival-2016',
    label: 'Arrival (2016)',
    icon: Folder,
    activeIcon: FolderFill,
  },
  {
    value: '/films/sci-fi/villeneuve/arrival-2016/extras',
    label: 'extras',
    icon: Folder,
    activeIcon: FolderFill,
  },
];

const FolderSection = () => {
  const [at, setAt] = useState(PATH[PATH.length - 1]?.value ?? '/');
  const crumbs = PATH.slice(0, PATH.findIndex((c) => c.value === at) + 1);
  return (
    <Section
      title="A folder path"
      note="Breadcrumbs show a path, as in the admin area's folder browser: ghost buttons joined by solid chevrons, the last crumb plain text marked as where you are, its icon solid. When the trail is longer than most (five by default), the first crumb stays and the middle folds into a menu behind a ghost button; the row scrolls to keep the end in view when it still runs out of room."
    >
      <Demo title="Folders" wide>
        <div className="bc-stack">
          <Breadcrumbs label="Folder" crumbs={crumbs} onNavigate={setAt} />
          <p className="bc-note">
            You're in <code>{at}</code>. Choose a crumb to go back up;{' '}
            <Button
              variant="link"
              size="sm"
              onClick={() => setAt(PATH[PATH.length - 1]?.value ?? '/')}
            >
              go deep again
            </Button>
            .
          </p>
        </div>
      </Demo>
      <Demo title="Small, with addresses" wide>
        <Breadcrumbs
          label="Settings"
          size="sm"
          crumbs={[
            {
              value: 'home',
              label: 'Home',
              href: '#/breadcrumbs',
              icon: Home,
              activeIcon: HomeFill,
            },
            { value: 'settings', label: 'Settings', href: '#/breadcrumbs' },
            {
              value: 'playback',
              label: 'Playback',
              icon: SlidersHorizontal,
              activeIcon: SlidersFill,
            },
          ]}
        />
      </Demo>
      <Demo title="Narrow">
        <div className="bc-narrow">
          <Breadcrumbs label="Folder" crumbs={PATH} most={9} />
        </div>
      </Demo>
    </Section>
  );
};
FolderSection.displayName = 'FolderSection';

const BreadcrumbsPage = () => <FolderSection />;
BreadcrumbsPage.displayName = 'BreadcrumbsPage';

export { BreadcrumbsPage };
