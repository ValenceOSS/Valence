import {
  Activity,
  Bell,
  Book,
  ClipboardList,
  Cog,
  Download,
  Folders,
  GlobeSearch,
  SlidersHorizontal,
  Users,
  Calendar,
  Compass,
  Film,
  Grid2x2,
  Headphones,
  Home,
  List,
  Tv,
  User,
} from "@keyline-icons/react";
import {
  Activity as ActivityFill,
  Cog as CogFill,
  Folders as FoldersFill,
  Users as UsersFill,
  Bell as BellFill,
  Book as BookFill,
  Calendar as CalendarFill,
  Compass as CompassFill,
  Film as FilmFill,
  Grid2x2 as Grid2x2Fill,
  Headphones as HeadphonesFill,
  Home as HomeFill,
  List as ListFill,
  Tv as TvFill,
  User as UserFill,
} from "@keyline-icons/react/fill";
import { useState } from "react";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { TabNav } from "@ValenceLabs/core/components/TabNav/TabNav";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { Demo } from "@ValenceLabsSite/lab/Demo";
import { Section } from "@ValenceLabsSite/lab/Section";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import "@ValenceLabsSite/pages/admin-lab.css";

const SHELVES = [
  "Overview",
  "Episodes",
  "Extras",
  "Cast and crew",
  "Reviews",
  "Related",
  "Details",
];

const PLACES = [
  { value: "home", label: "Home", href: "#/tabs", icon: Home, activeIcon: HomeFill },
  { value: "shows", label: "Shows", href: "#/tabs", icon: Tv, activeIcon: TvFill },
  { value: "films", label: "Films", href: "#/tabs", icon: Film, activeIcon: FilmFill },
  { value: "audio", label: "Audio", href: "#/tabs", icon: Headphones, activeIcon: HeadphonesFill },
  { value: "books", label: "Books", href: "#/tabs", icon: Book, activeIcon: BookFill },
  { value: "discover", label: "Discover", href: "#/tabs", icon: Compass, activeIcon: CompassFill },
  {
    value: "calendar",
    label: "Calendar",
    href: "#/tabs",
    icon: Calendar,
    activeIcon: CalendarFill,
  },
];

const REQUEST_PAGES = [
  { value: "requests", label: "Requests", href: "#/tabs", icon: Grid2x2 },
  {
    value: "catalogue",
    label: "Catalogue",
    href: "#/tabs",
    icon: ClipboardList,
    badge: (
      <Badge tone="error" soft size="tally">
        1
      </Badge>
    ),
  },
  { value: "indexers", label: "Indexers", href: "#/tabs", icon: GlobeSearch },
  { value: "quality", label: "Quality profiles", href: "#/tabs", icon: SlidersHorizontal },
  { value: "downloads", label: "Downloads", href: "#/tabs", icon: Download },
];

const adminPlaces = (page: string, onPage: (value: string) => void) => [
  { value: "overview", label: "Overview", href: "#/tabs", icon: Grid2x2, activeIcon: Grid2x2Fill },
  {
    value: "activity",
    label: "Activity",
    href: "#/tabs",
    icon: Activity,
    activeIcon: ActivityFill,
  },
  {
    value: "content",
    label: "Content",
    href: "#/tabs",
    icon: Folders,
    activeIcon: FoldersFill,
    badge: (
      <Badge size="tally" icon={null}>
        2,481
      </Badge>
    ),
  },
  { value: "people", label: "People", href: "#/tabs", icon: Users, activeIcon: UsersFill },
  {
    value: "requests",
    label: "Requests",
    href: "#/tabs",
    icon: Grid2x2,
    activeIcon: Grid2x2Fill,
    badge: (
      <Badge tone="error" soft size="tally">
        1
      </Badge>
    ),
    menu: { label: "Requests", items: REQUEST_PAGES, value: page, onValueChange: onPage },
  },
  { value: "system", label: "System", href: "#/tabs", icon: Cog, activeIcon: CogFill },
];

const TabsPage = () => {
  const [admin, setAdmin] = useState("overview");
  const [requestPage, setRequestPage] = useState("requests");
  const [tab, setTab] = useState("overview");
  const [place, setPlace] = useState("home");
  const [library, setLibrary] = useState("home-all");
  const [films, setFilms] = useState("home-films");
  return (
    <>
      <Section
        title="Segmented"
        note="Tabs is built on Base UI's Tabs. TabList's segmented look is ToggleGroup's: the active tab sits on a primary mark that slides to the next, its icon turning solid. Arrow keys move between tabs and Enter or Space opens one; the panel slides in from the side its tab lies on."
      >
        <Demo title="Switching panels" wide>
          <Tabs value={tab} onValueChange={setTab}>
            <div className="in-stack">
              <TabList label="Profile">
                <Tab value="overview" icon={User} activeIcon={UserFill}>
                  Overview
                </Tab>
                <Tab value="alerts" icon={Bell} activeIcon={BellFill}>
                  Alerts
                </Tab>
                <Tab value="library" icon={Grid2x2} activeIcon={Grid2x2Fill}>
                  Library
                </Tab>
                <Tab value="locked" disabled>
                  Locked
                </Tab>
              </TabList>
              <TabPanel value="overview">
                <p className="tb-panel">Your name, picture and who can see what you watch.</p>
              </TabPanel>
              <TabPanel value="alerts">
                <p className="tb-panel">New episodes, finished downloads and requests you made.</p>
              </TabPanel>
              <TabPanel value="library">
                <p className="tb-panel">
                  Folders Valence reads, and how often it looks for changes.
                </p>
              </TabPanel>
            </div>
          </Tabs>
        </Demo>
        <Demo title="Icons only, small" wide>
          <Tabs defaultValue="grid">
            <TabList label="Layout" size="sm">
              <Tab value="grid" icon={Grid2x2} activeIcon={Grid2x2Fill} label="Grid" />
              <Tab value="list" icon={List} activeIcon={ListFill} label="List" />
            </TabList>
          </Tabs>
        </Demo>
      </Section>
      <Section
        title="Underline"
        note="The underline look is for the tabs at the top of a page: a bar slides under the active tab along a hairline. When there are more than fit, the row scrolls and keeps the active tab in view."
      >
        <Demo title="A title's page" wide>
          <Tabs defaultValue="Overview">
            <div className="in-stack tb-narrow">
              <TabList label="Arrival" look="underline">
                {SHELVES.map((s) => (
                  <Tab key={s} value={s}>
                    {s}
                  </Tab>
                ))}
              </TabList>
              {SHELVES.map((s) => (
                <TabPanel key={s} value={s}>
                  <p className="tb-panel">{s} for Arrival.</p>
                </TabPanel>
              ))}
            </div>
          </Tabs>
        </Demo>
      </Section>
      <Section
        title="Top navigation"
        note="TabNav is the capsule of places across the top of the app. They're links, not tabs, since each is a page: the current one is marked for screen readers and its icon opens beside its name, solid. The mark follows the pointer or keyboard focus and settles back on the current place when it leaves. A place with choices, such as Shows or Films with libraries on several servers, opens a Dropdown to pick one, its libraries grouped under each server's name."
      >
        <Demo title="The app's places" wide>
          <div className="tb-hero">
            <TabNav
              label="Places"
              items={PLACES.map((p) =>
                p.value === "films"
                  ? {
                      ...p,
                      choices: {
                        label: "Film library",
                        options: [
                          { value: "home-films", label: "All films", group: "Home" },
                          { value: "home-4k", label: "4K", group: "Home" },
                          { value: "home-classics", label: "Classics", group: "Home" },
                          { value: "cabin-films", label: "All films", group: "Cabin" },
                          { value: "mum-films", label: "All films", group: "Mum's server" },
                          { value: "mum-family", label: "Family", group: "Mum's server" },
                        ],
                        value: films,
                        onValueChange: setFilms,
                      },
                    }
                  : p.value === "shows"
                    ? {
                        ...p,
                        choices: {
                          label: "Show library",
                          options: [
                            { value: "home-all", label: "All shows", group: "Home" },
                            { value: "home-kids", label: "Kids", group: "Home" },
                            { value: "home-anime", label: "Anime", group: "Home" },
                            { value: "cabin-all", label: "All shows", group: "Cabin" },
                            { value: "cabin-docs", label: "Documentaries", group: "Cabin" },
                            { value: "mum-all", label: "All shows", group: "Mum's server" },
                          ],
                          value: library,
                          onValueChange: setLibrary,
                        },
                      }
                    : p,
              )}
              value={place}
              onNavigate={setPlace}
              shape="pill"
            />
          </div>
        </Demo>
      </Section>
      <Section
        title="Admin bar"
        note="TabNav's bar look is the row of sections across the top of the admin area: no capsule, every place shows its icon, and the current one sits on a raised pill that slides with the bounce when you move. A place can carry a badge, such as one request waiting, and a place with pages of its own opens a Dropdown of them on hover or press, under a group label, each page a link with its icon and its own badge."
      >
        <Demo title="Admin sections, Requests with its pages" wide>
          <div className="tb-bar">
            <TabNav
              look="bar"
              label="Admin"
              items={adminPlaces(requestPage, setRequestPage)}
              value={admin}
              onNavigate={setAdmin}
            />
          </div>
        </Demo>
      </Section>
      <Section
        title="Plain"
        note="The plain look has no track, for tabs in a sidebar or a toolbar: the mark is a soft wash."
      >
        <Demo title="In a toolbar" wide>
          <Tabs defaultValue="all">
            <TabList label="Notifications" look="plain" size="sm">
              <Tab value="all" icon={Bell} activeIcon={BellFill}>
                All
              </Tab>
              <Tab value="mentions">Mentions</Tab>
              <Tab value="requests">Requests</Tab>
            </TabList>
          </Tabs>
        </Demo>
      </Section>
    </>
  );
};
TabsPage.displayName = "TabsPage";

export { TabsPage };
