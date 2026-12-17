import {
  Activity,
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Cog,
  Download,
  Folders,
  GlobeSearch,
  Grid2x2,
  Info,
  Layers,
  RefreshCw,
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
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { CardSparkline } from '@ValenceLabs/graphs/components/CardSparkline/CardSparkline';
import { CardStat } from '@ValenceLabs/graphs/components/CardStat/CardStat';
import { ShareBar } from '@ValenceLabs/core/components/ShareBar/ShareBar';
import { DataTable } from '@ValenceLabs/core/components/DataTable/DataTable';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { TabNav } from '@ValenceLabs/core/components/TabNav/TabNav';
import './admin-lab.css';

const wave = (n: number, base: number, swing: number, seed: number) =>
  Array.from({ length: n }, (_, at) =>
    Math.max(
      0,
      base + Math.sin(at / 3.1 + seed) * swing + Math.sin(at / 1.4 + seed * 3) * swing * 0.3,
    ),
  );

const TB = (gb: number) => (gb >= 1000 ? `${(gb / 1000).toFixed(1)} TB` : `${Math.round(gb)} GB`);

const about = (what: string) => (
  <Button variant="ghost" size="xs" icon={Info} label={`About ${what}`} />
);

const REQUEST_PAGES = [
  { value: 'requests', label: 'Requests', href: '#/screen-admin', icon: Grid2x2 },
  {
    value: 'catalogue',
    label: 'Catalogue',
    href: '#/screen-admin',
    icon: ClipboardList,
    badge: (
      <Badge tone="error" soft size="tally">
        1
      </Badge>
    ),
  },
  { value: 'indexers', label: 'Indexers', href: '#/screen-admin', icon: GlobeSearch },
  { value: 'quality', label: 'Quality profiles', href: '#/screen-admin', icon: SlidersHorizontal },
  { value: 'downloads', label: 'Downloads', href: '#/screen-admin', icon: Download },
];

type Step = { id: string; title: string; detail: string; done: boolean };

const STEPS: Step[] = [
  {
    id: 'library',
    title: 'Add a library',
    detail:
      'A library is a folder of one type of media: films, shows, music or books. Add the folder and Valence does the rest.',
    done: true,
  },
  {
    id: 'key',
    title: 'Add a metadata key',
    detail:
      'Titles, artwork, years and ratings come from The Movie Database (TMDB). To get a free API key, sign in to TMDB and open Settings, then API.',
    done: false,
  },
  {
    id: 'scan',
    title: 'Scan your libraries',
    detail:
      'Scanning finds the files in each folder and fetches their metadata. Nothing can be played until a scan has run.',
    done: false,
  },
];

type Happening = {
  id: string;
  who: string;
  what: string;
  title: string;
  device: string;
  when: string;
  state: string;
  tone: BadgeTone;
};

const ACTIVITY: Happening[] = [
  {
    id: 'a1',
    who: 'Maya Okafor',
    what: 'Watching',
    title: 'Dune: Part Two',
    device: 'Living room TV',
    when: 'Now',
    state: 'Direct play',
    tone: 'success',
  },
  {
    id: 'a2',
    who: 'Theo Lindqvist',
    what: 'Watching',
    title: 'Blade Runner 2049',
    device: 'iPad',
    when: 'Now',
    state: 'Transcoding 4K → 1080p',
    tone: 'working',
  },
  {
    id: 'a3',
    who: 'Ana Ruiz',
    what: 'Requested',
    title: 'Arrival',
    device: 'iPhone',
    when: '12 min ago',
    state: 'Waiting',
    tone: 'pending',
  },
  {
    id: 'a4',
    who: 'Jun Park',
    what: 'Listened to',
    title: 'In Rainbows',
    device: 'Mac',
    when: '38 min ago',
    state: 'Finished',
    tone: 'ended',
  },
  {
    id: 'a5',
    who: 'Maya Okafor',
    what: 'Watched',
    title: 'Interstellar',
    device: 'Living room TV',
    when: 'Yesterday, 22:14',
    state: 'Finished',
    tone: 'ended',
  },
  {
    id: 'a6',
    who: 'Theo Lindqvist',
    what: 'Signed in',
    title: 'New device',
    device: 'Firefox on Windows',
    when: 'Yesterday, 19:02',
    state: 'Check it',
    tone: 'warning',
  },
];

const COLUMNS: DataTableColumn<Happening>[] = [
  {
    accessorKey: 'who',
    header: 'Who',
    size: 190,
    cell: ({ row }) => (
      <span className="sa-who">
        <Avatar name={row.original.who} size="xs" tooltip={false} />
        {row.original.who}
      </span>
    ),
  },
  {
    accessorKey: 'title',
    header: 'What',
    size: 260,
    meta: { fills: true },
    cell: ({ row }) => (
      <span className="sa-what">
        <span>{row.original.what}</span> <b>{row.original.title}</b>
      </span>
    ),
  },
  { accessorKey: 'device', header: 'Device', size: 170, meta: { hidesOnPhones: true } },
  {
    accessorKey: 'state',
    header: 'Status',
    size: 200,
    cell: ({ row }) => (
      <Badge tone={row.original.tone} shine={row.original.tone === 'working'} soft>
        {row.original.state}
      </Badge>
    ),
  },
  { accessorKey: 'when', header: 'When', size: 140, meta: { end: true } },
];

const ScreenAdminPage = () => {
  const [section, setSection] = useState('overview');
  const [requestPage, setRequestPage] = useState('requests');
  const [range, setRange] = useState<string | null>('week');
  const next = STEPS.find((s) => !s.done)?.id;
  const places = [
    {
      value: 'overview',
      label: 'Overview',
      href: '#/screen-admin',
      icon: Grid2x2,
      activeIcon: Grid2x2Fill,
    },
    {
      value: 'activity',
      label: 'Activity',
      href: '#/screen-admin',
      icon: Activity,
      activeIcon: ActivityFill,
    },
    {
      value: 'content',
      label: 'Content',
      href: '#/screen-admin',
      icon: Folders,
      activeIcon: FoldersFill,
      badge: (
        <Badge size="tally" icon={null}>
          2,481
        </Badge>
      ),
    },
    {
      value: 'people',
      label: 'People',
      href: '#/screen-admin',
      icon: Users,
      activeIcon: UsersFill,
    },
    {
      value: 'requests',
      label: 'Requests',
      href: '#/screen-admin',
      icon: Grid2x2,
      activeIcon: Grid2x2Fill,
      badge: (
        <Badge tone="error" soft size="tally">
          1
        </Badge>
      ),
      menu: {
        label: 'Requests',
        items: REQUEST_PAGES,
        value: requestPage,
        onValueChange: setRequestPage,
      },
    },
    { value: 'system', label: 'System', href: '#/screen-admin', icon: Cog, activeIcon: CogFill },
  ];
  return (
    <div className="screen-frame sa-frame">
      <header className="sa-head">
        <span className="sa-brand">
          <Layers aria-hidden="true" />
          DanFlix
        </span>
        <div className="sa-search">
          <Input
            size="sm"
            shape="pill"
            icon={Search}
            placeholder="Search people, titles and settings"
            aria-label="Search the admin area"
            end={<Kbd keys={['mod', 'K']} size="sm" />}
          />
        </div>
        <div className="sa-pills">
          <Badge tone="success" soft size="md">
            2 streaming
          </Badge>
          <Badge tone="working" shine soft size="md">
            Scanning Films
          </Badge>
          <Badge tone="outline" size="md" icon={null}>
            v0.48.2
          </Badge>
        </div>
      </header>
      <div className="sa-tabs">
        <TabNav
          look="bar"
          label="Admin"
          items={places}
          value={section}
          onNavigate={setSection}
          defaultMenu="requests"
        />
      </div>
      <main className="sa-body">
        <Card
          title="Set up Valence"
          actions={
            <Button variant="ghost" size="xs">
              Hide
            </Button>
          }
          padding="sm"
        >
          <p className="sa-intro">Three steps and your media is ready to watch.</p>
          <ol className="sa-steps">
            {STEPS.map((step, at) => (
              <li
                key={step.id}
                className="sa-step"
                data-done={step.done || undefined}
                data-next={step.id === next || undefined}
              >
                {step.done ? (
                  <Badge tone="success" label="Done" size="md" />
                ) : (
                  <span className="sa-num" aria-hidden="true">
                    {at + 1}
                  </span>
                )}
                <div className="sa-step-words">
                  <p className="sa-step-title">
                    {step.title}
                    {step.id === next ? (
                      <Badge tone="accent" icon={null}>
                        Start here
                      </Badge>
                    ) : null}
                  </p>
                  {step.done ? null : <p className="sa-step-detail">{step.detail}</p>}
                </div>
                {step.id === next ? (
                  <div className="sa-step-actions">
                    <Button variant="primary" size="sm">
                      Get a free key
                    </Button>
                    <Button variant="ghost" size="sm">
                      Add it in Settings
                    </Button>
                  </div>
                ) : step.done ? null : (
                  <Button variant="secondary" size="sm" disabled>
                    Scan all libraries
                  </Button>
                )}
              </li>
            ))}
          </ol>
        </Card>
        <div className="sa-readings">
          <Card title="CPU" actions={about('CPU')}>
            <CardStat
              value="1%"
              trend={wave(36, 2, 1, 1)}
              trendMax={100}
              trendLabel="CPU over the last minute"
              tone="accent"
            />
          </Card>
          <Card title="Memory" actions={about('memory')}>
            <CardStat
              value="34%"
              trend={wave(36, 34, 2, 2)}
              trendMax={60}
              trendLabel="Memory over the last minute"
              tone="success"
            />
          </Card>
          <Card title="Graphics" actions={about('graphics')}>
            <CardStat
              value="18%"
              trend={wave(36, 18, 9, 3)}
              trendMax={100}
              trendLabel="Graphics over the last minute"
              tone="warning"
            />
          </Card>
          <Card title="Storage" actions={about('storage')}>
            <CardStat
              value="12 MB/s"
              trend={wave(36, 12, 8, 6)}
              trendLabel="Disk reads over the last minute"
              tone="quiet"
            />
          </Card>
          <Card title="Network" actions={about('network')}>
            <CardStat
              value={
                <>
                  <span className="ad-flow">
                    <ArrowDown aria-hidden="true" />
                    54 KB/s
                  </span>
                  <span className="ad-flow">
                    <ArrowUp aria-hidden="true" />
                    131 KB/s
                  </span>
                </>
              }
              detail="0 B/s streaming to viewers"
              trend={wave(36, 80, 50, 4)}
              trendLabel="Network over the last minute"
              tone="info"
            />
          </Card>
        </div>
        <div className="sa-pair">
          <Card
            title="Server load"
            actions={
              <Select size="sm" value={range} onValueChange={setRange} aria-label="Range">
                <SelectItem value="hour">Last hour</SelectItem>
                <SelectItem value="day">Last 24 hours</SelectItem>
                <SelectItem value="week">Last 7 days</SelectItem>
              </Select>
            }
          >
            <div className="ad-load">
              <div className="ad-facts">
                <span>
                  <b>23%</b>Average
                </span>
                <span>
                  <b>87%</b>Peak, Sat 21:40
                </span>
                <span>
                  <b>6</b>Most streams at once
                </span>
                <span>
                  <b>41 h</b>Watched
                </span>
              </div>
              <CardSparkline
                label="Server load over the last 7 days"
                points={wave(84, 28, 22, 5)}
                size="lg"
                tone="accent"
              />
            </div>
          </Card>
          <Card
            title="Disk usage"
            actions={
              <>
                <Button variant="ghost" size="xs" icon={RefreshCw}>
                  Rescan
                </Button>
                <Button variant="secondary" size="xs">
                  Manage
                </Button>
              </>
            }
          >
            <div className="sa-disk">
              <ShareBar
                label="/media, 8 TB"
                total={8000}
                format={TB}
                headline={{ value: '1.9 TB', caption: 'free of 8 TB on /media' }}
                parts={[
                  { label: 'Films', amount: 3420 },
                  { label: 'Shows', amount: 2150 },
                  { label: 'Music', amount: 412 },
                  { label: 'Valence', amount: 96 },
                ]}
              />
            </div>
          </Card>
        </div>
        <Card
          title="Recent activity"
          actions={
            <Button variant="ghost" size="xs">
              See all
            </Button>
          }
          padding="none"
        >
          <DataTable
            label="Recent activity"
            columns={COLUMNS}
            rows={ACTIVITY}
            getRowId={(r) => r.id}
            look="flush"
          />
        </Card>
      </main>
    </div>
  );
};
ScreenAdminPage.displayName = 'ScreenAdminPage';

export { ScreenAdminPage };
