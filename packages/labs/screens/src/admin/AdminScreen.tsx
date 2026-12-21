import {
  Activity,
  ClipboardList,
  Cog,
  Download,
  Folders,
  GlobeSearch,
  Grid2x2,
  Layers,
  Search,
  SlidersHorizontal,
  Users,
} from '@keyline-icons/react';
import {
  Activity as ActivityFill,
  Cog as CogFill,
  Folders as FoldersFill,
  Grid2x2 as Grid2x2Fill,
  Users as UsersFill,
} from '@keyline-icons/react/fill';
import { useState } from 'react';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import { TabNav } from '@ValenceLabs/core/components/TabNav/TabNav';
import { ActivityCard } from '@ValenceLabs/screens/admin/ActivityCard';
import type { AdminScreenProps } from '@ValenceLabs/screens/admin/AdminScreen.types';
import { DiskCard } from '@ValenceLabs/screens/admin/DiskCard';
import { LoadCard } from '@ValenceLabs/screens/admin/LoadCard';
import { ReadingCards } from '@ValenceLabs/screens/admin/ReadingCards';
import { SetupCard } from '@ValenceLabs/screens/admin/SetupCard';
import './admin.css';

const AdminScreen = ({
  name,
  version,
  href,
  streaming,
  scanning,
  titles,
  requests,
  done,
  readings,
  load,
  disk,
  activity,
}: AdminScreenProps) => {
  const [section, setSection] = useState('overview');
  const [requestPage, setRequestPage] = useState('requests');
  const waiting = (
    <Badge tone="error" soft size="tally">
      {requests}
    </Badge>
  );
  const requestPages = [
    { value: 'requests', label: say('common.requests'), href, icon: Grid2x2 },
    {
      value: 'catalogue',
      label: say('common.catalogue'),
      href,
      icon: ClipboardList,
      badge: waiting,
    },
    { value: 'indexers', label: say('common.indexers'), href, icon: GlobeSearch },
    {
      value: 'quality',
      label: say('screens.importWizard.arrImportStep.qualityProfiles'),
      href,
      icon: SlidersHorizontal,
    },
    { value: 'downloads', label: say('common.downloads'), href, icon: Download },
  ];
  const places = [
    {
      value: 'overview',
      label: say('screens.adminArea.adminSections.overview'),
      href,
      icon: Grid2x2,
      activeIcon: Grid2x2Fill,
    },
    {
      value: 'activity',
      label: say('screens.adminArea.adminSections.activity'),
      href,
      icon: Activity,
      activeIcon: ActivityFill,
    },
    {
      value: 'content',
      label: say('screens.adminArea.adminSections.content'),
      href,
      icon: Folders,
      activeIcon: FoldersFill,
      badge: (
        <Badge size="tally" icon={null}>
          {titles.toLocaleString()}
        </Badge>
      ),
    },
    {
      value: 'people',
      label: say('common.people'),
      href,
      icon: Users,
      activeIcon: UsersFill,
    },
    {
      value: 'requests',
      label: say('common.requests'),
      href,
      icon: Grid2x2,
      activeIcon: Grid2x2Fill,
      badge: waiting,
      menu: {
        label: say('common.requests'),
        items: requestPages,
        value: requestPage,
        onValueChange: setRequestPage,
      },
    },
    {
      value: 'system',
      label: say('common.system'),
      href,
      icon: Cog,
      activeIcon: CogFill,
    },
  ];
  return (
    <div className="screen-frame sa-frame">
      <header className="sa-head">
        <span className="sa-brand">
          <Layers aria-hidden="true" />
          {name}
        </span>
        <div className="sa-search">
          <Input
            size="sm"
            shape="pill"
            icon={Search}
            placeholder={say('labsScreens.admin.searchPeopleTitlesAndSettings')}
            aria-label={say('screens.adminPage.adminSearch.searchTheAdminArea')}
            end={<Kbd keys={['mod', 'K']} size="sm" />}
          />
        </div>
        <div className="sa-pills">
          <Badge tone="success" soft size="md">
            {sayCount('labsScreens.admin.count.streaming', streaming)}
          </Badge>
          <Badge tone="working" shine soft size="md">
            {say('screens.importWizard.scanFollower.scanningName', { name: scanning })}
          </Badge>
          <Badge tone="outline" size="md" icon={null}>
            {say('screens.adminPage.valenceVersion', { version })}
          </Badge>
        </div>
      </header>
      <div className="sa-tabs">
        <TabNav
          look="bar"
          label={say('screens.accountDialog.admin')}
          items={places}
          value={section}
          onNavigate={setSection}
          defaultMenu="requests"
        />
      </div>
      <main className="sa-body">
        <SetupCard done={done} />
        <ReadingCards readings={readings} />
        <div className="sa-pair">
          <LoadCard load={load} />
          <DiskCard disk={disk} />
        </div>
        <ActivityCard activity={activity} />
      </main>
    </div>
  );
};
AdminScreen.displayName = 'AdminScreen';

export { AdminScreen };
