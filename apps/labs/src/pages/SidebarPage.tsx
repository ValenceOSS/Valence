import {
  Activity,
  Bell,
  Book,
  Palette,
  Play,
  Search,
  UserPen,
  CircleCheck,
  Clock,
  Download,
  Film,
  Headphones,
  Home,
  Inbox,
  Puzzle,
  Server,
  Settings,
  Shield,
  Tv,
  Users,
} from '@keyline-icons/react';
import {
  Activity as ActivityFill,
  Bell as BellFill,
  Book as BookFill,
  Download as DownloadFill,
  Palette as PaletteFill,
  Play as PlayFill,
  Puzzle as PuzzleFill,
  Settings as SettingsFill,
  Shield as ShieldFill,
  UserPen as UserPenFill,
  Users as UsersFill,
  CircleCheck as CircleCheckFill,
  Clock as ClockFill,
  Film as FilmFill,
  Headphones as HeadphonesFill,
  Home as HomeFill,
  Inbox as InboxFill,
  Server as ServerFill,
  Tv as TvFill,
} from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Sidebar } from '@ValenceLabs/core/components/Sidebar/Sidebar';
import type {
  SidebarGroupData,
  SidebarState,
} from '@ValenceLabs/core/components/Sidebar/Sidebar.types';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';

const GROUPS: readonly SidebarGroupData[] = [
  {
    id: 'library',
    items: [
      { value: 'home', label: 'Home', icon: Home, activeIcon: HomeFill },
      { value: 'shows', label: 'Shows', icon: Tv, activeIcon: TvFill },
      { value: 'films', label: 'Films', icon: Film, activeIcon: FilmFill },
      { value: 'audio', label: 'Audio', icon: Headphones, activeIcon: HeadphonesFill },
      { value: 'books', label: 'Books', icon: Book, activeIcon: BookFill },
    ],
  },
  {
    id: 'requests',
    label: 'Requests',
    foldable: true,
    items: [
      {
        value: 'pending',
        label: 'Waiting for you',
        icon: Inbox,
        activeIcon: InboxFill,
        count: 3,
        urgent: true,
      },
      {
        value: 'approved',
        label: 'Approved',
        icon: CircleCheck,
        activeIcon: CircleCheckFill,
        count: 12,
      },
      { value: 'history', label: 'History', icon: Clock, activeIcon: ClockFill },
    ],
  },
  {
    id: 'servers',
    label: 'Servers',
    foldable: true,
    items: [
      { value: 'srv-home', label: 'Home', icon: Server, activeIcon: ServerFill },
      { value: 'srv-cabin', label: 'Cabin', icon: Server, activeIcon: ServerFill },
      { value: 'srv-mum', label: "Mum's server", icon: Server, activeIcon: ServerFill, count: 140 },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    items: [
      { value: 'users', label: 'People', icon: Users },
      { value: 'activity', label: 'Activity', icon: Activity },
      { value: 'downloads', label: 'Downloads', icon: Download },
      { value: 'plugins', label: 'Plugins', icon: Puzzle },
      { value: 'security', label: 'Security', icon: Shield },
      { value: 'alerts', label: 'Notifications', icon: Bell, activeIcon: BellFill },
      { value: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const STATES: readonly SidebarState[] = ['open', 'rail', 'hidden'];

const AppSection = () => {
  const [place, setPlace] = useState('home');
  const [state, setState] = useState<SidebarState>('open');
  const [look, setLook] = useState('flush');
  return (
    <Section
      title="In the app"
      note="A wash follows the pointer or keyboard focus from place to place and settles back on the current one; in a foldable group a bar on the group's line marks the current place too. Foldable groups fold away on Base UI's Collapsible and show the total waiting inside while folded. The toggle tucks the sidebar into a rail of icons, where counts become dots, and the edges fade when there's more to scroll. header sits beside the toggle and footer under the places; both step aside in the rail."
    >
      <Demo title="Library" wide>
        <div className="sb-controls">
          <ToggleGroup
            label="Sidebar"
            size="sm"
            value={state}
            onValueChange={(v: string) => setState(STATES.find((s) => s === v) ?? 'open')}
          >
            <Toggle value="open">Open</Toggle>
            <Toggle value="rail">Rail</Toggle>
            <Toggle value="hidden">Hidden</Toggle>
          </ToggleGroup>
          <ToggleGroup label="Look" size="sm" value={look} onValueChange={setLook}>
            <Toggle value="flush">Flush</Toggle>
            <Toggle value="floating">Floating</Toggle>
          </ToggleGroup>
        </div>
        <div className="sb-frame">
          <Sidebar
            label="Library"
            groups={GROUPS}
            value={place}
            onNavigate={setPlace}
            state={state}
            onStateChange={setState}
            look={look === 'floating' ? 'floating' : 'flush'}
            header={
              <>
                <span className="sb-logo" aria-hidden="true" />
                Valence
              </>
            }
            footer={
              <div className="sb-user">
                <span className="sb-avatar" aria-hidden="true">
                  D
                </span>
                <span>
                  <b>Dan</b>
                  <small>Owner</small>
                </span>
              </div>
            }
          />
          <main className="sb-main">
            <p className="sb-here">
              {GROUPS.flatMap((g) => g.items).find((i) => i.value === place)?.label}
            </p>
          </main>
        </div>
      </Demo>
    </Section>
  );
};
AppSection.displayName = 'AppSection';

const SETTINGS: readonly SidebarGroupData[] = [
  {
    id: 'you',
    items: [
      { value: 'profile', label: 'Profile', icon: UserPen, activeIcon: UserPenFill },
      { value: 'requests', label: 'Requests', icon: Inbox, activeIcon: InboxFill, count: 1 },
      {
        value: 'notifications',
        label: 'Notifications',
        icon: Bell,
        activeIcon: BellFill,
        count: 240,
      },
    ],
  },
  {
    id: 'prefs',
    label: 'Preferences',
    items: [
      { value: 'appearance', label: 'Appearance', icon: Palette, activeIcon: PaletteFill },
      { value: 'playback', label: 'Playback', icon: Play, activeIcon: PlayFill },
      { value: 'homepage', label: 'Home page', icon: Home, activeIcon: HomeFill },
    ],
  },
  {
    id: 'access',
    label: 'Sign-in and devices',
    items: [
      { value: 'profiles', label: 'Profiles', icon: Users, activeIcon: UsersFill },
      { value: 'security', label: 'Security', icon: Shield, activeIcon: ShieldFill },
      { value: 'devices', label: 'Downloads', icon: Download, activeIcon: DownloadFill },
    ],
  },
  {
    id: 'watching',
    label: 'Watching and sharing',
    items: [
      { value: 'history', label: 'History', icon: Clock, activeIcon: ClockFill },
      { value: 'plugins', label: 'Plugins', icon: Puzzle, activeIcon: PuzzleFill },
    ],
  },
];

const ADMIN: readonly SidebarGroupData[] = [
  {
    id: 'main',
    items: [
      { value: 'overview', label: 'Overview', icon: Home, activeIcon: HomeFill },
      { value: 'activity', label: 'Activity', icon: Activity, activeIcon: ActivityFill },
      { value: 'content', label: 'Content', icon: Film, activeIcon: FilmFill },
      { value: 'people', label: 'People', icon: Users, activeIcon: UsersFill },
      {
        value: 'requests',
        label: 'Requests',
        icon: Inbox,
        activeIcon: InboxFill,
        count: 1,
        urgent: true,
      },
    ],
  },
  {
    id: 'system',
    items: [{ value: 'system', label: 'System', icon: Settings, activeIcon: SettingsFill }],
  },
];

const CardsSection = () => {
  const [place, setPlace] = useState('profile');
  return (
    <Section
      title="Cards"
      note="The cards layout sets each group on a card under its heading, as in settings, here with a footer for the server's version: icons are solid, hairlines divide the places and step aside around the lit one, and groups don't fold."
    >
      <Demo title="Settings" wide>
        <div className="sb-frame sb-tall">
          <Sidebar
            label="Settings"
            layout="cards"
            groups={SETTINGS}
            value={place}
            onNavigate={setPlace}
            footer={<span className="sb-foot">Server 1.11.0</span>}
          />
          <main className="sb-main">
            <p className="sb-here">
              {SETTINGS.flatMap((g) => g.items).find((i) => i.value === place)?.label}
            </p>
          </main>
        </div>
      </Demo>
    </Section>
  );
};
CardsSection.displayName = 'CardsSection';

const TopSection = () => {
  const [place, setPlace] = useState('overview');
  return (
    <Section
      title="Across the top"
      note="With placement top, the same places run in a row under the header, which holds the brand and actions, as in the admin area: groups sit side by side with a hairline between them, headings and folding drop away, and the row scrolls sideways when it runs out of room."
    >
      <Demo title="Admin" wide>
        <div className="sb-frame sb-col">
          <Sidebar
            label="Admin"
            placement="top"
            groups={ADMIN}
            value={place}
            onNavigate={setPlace}
            header={
              <>
                <span className="sb-logo" aria-hidden="true" />
                DanFlix
                <Button variant="secondary" size="sm" icon={Search} className="sb-search">
                  Search the admin area
                </Button>
              </>
            }
          />
          <main className="sb-main sb-flat">
            <p className="sb-here">
              {ADMIN.flatMap((g) => g.items).find((i) => i.value === place)?.label}
            </p>
          </main>
        </div>
      </Demo>
    </Section>
  );
};
TopSection.displayName = 'TopSection';

const SidebarPage = () => (
  <>
    <AppSection />
    <CardsSection />
    <TopSection />
  </>
);
SidebarPage.displayName = 'SidebarPage';

export { SidebarPage };
