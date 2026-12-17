import { ChevronRight, Download, RefreshCw } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section as LabSection } from '@ValenceLabsSite/lab/Section';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { TabPanel } from '@ValenceLabs/core/components/TabPanel/TabPanel';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';

const FILMS = [
  { title: 'Dune: Part Two', tint: 'linear-gradient(160deg,#c98a4b,#3b2414)' },
  { title: 'Arrival', tint: 'linear-gradient(160deg,#8fa3b5,#1d2733)' },
  { title: 'Blade Runner 2049', tint: 'linear-gradient(160deg,#e07b39,#2a1430)' },
  { title: 'The Prestige', tint: 'linear-gradient(160deg,#9b8c6f,#1f1b14)' },
  { title: 'Sicario', tint: 'linear-gradient(160deg,#c2a36b,#2b2418)' },
];

const BARS = [32, 48, 41, 66, 58, 80, 72];

const SectionPage = () => (
  <LabSection
    title="Section"
    note="It's a part of a page with a heading, laid flat on the page: a small title over a thin line, with the part's own controls at the end, and the content beneath. It draws no box, so it's never a card and can't end up as a card inside one. Inset sets the content into a well, for a chart, list or table that should read as one thing. Shelf is the larger heading a page of rows uses, with no line, for things like Recently added with See all at the end. Tabs sit under the title row, as they do in a Card."
  >
    <Demo title="Quiet, with controls" wide>
      <div className="sc-page">
        <Section
          title="Downloads"
          actions={<Button variant="ghost" size="xs" icon={RefreshCw} label="Refresh" />}
        >
          <List>
            <ListRow icon={Download} title="Dune: Part Two" description="18.4 GB · 3 minutes left">
              <Progress label="Downloading Dune: Part Two" value={64} tone="info" />
            </ListRow>
            <ListRow icon={Download} title="Arrival" description="9.1 GB">
              <Badge tone="pending" soft>
                Waiting
              </Badge>
            </ListRow>
          </List>
        </Section>
        <Section title="Playback">
          <List>
            <ListRow title="Autoplay next episode">
              <Switch label="Autoplay next episode" hideLabel defaultChecked />
            </ListRow>
            <ListRow title="Skip intros">
              <Switch label="Skip intros" hideLabel />
            </ListRow>
          </List>
        </Section>
      </div>
    </Demo>
    <Demo title="Inset, for a chart" wide>
      <div className="sc-page">
        <Section
          title="Hours watched this week"
          inset
          actions={
            <Badge tone="success" soft>
              Up 12%
            </Badge>
          }
        >
          <div
            className="sc-chart"
            role="img"
            aria-label="Hours watched each day this week, rising from 3 to 8"
          >
            {BARS.map((height, day) => (
              <span key={day} style={{ height: `${height}%` }} />
            ))}
          </div>
        </Section>
      </div>
    </Demo>
    <Demo title="Shelf" wide>
      <div className="sc-page">
        <Section
          size="shelf"
          title="Recently added"
          actions={
            <Link href="#/section" look="muted">
              See all <ChevronRight className="sc-chev" aria-hidden="true" />
            </Link>
          }
        >
          <div className="sc-shelf">
            {FILMS.map((film) => (
              <div key={film.title} className="sc-poster">
                <span style={{ background: film.tint }} />
                <p>{film.title}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </Demo>
    <Demo title="With tabs" wide>
      <div className="sc-page">
        <Tabs defaultValue="films">
          <Section
            title="Library"
            tabs={
              <TabList label="Library" look="underline" size="sm">
                <Tab value="films">Films</Tab>
                <Tab value="shows">Shows</Tab>
                <Tab value="music">Music</Tab>
              </TabList>
            }
          >
            <TabPanel value="films">
              <p className="sc-copy">1,204 films across two drives.</p>
            </TabPanel>
            <TabPanel value="shows">
              <p className="sc-copy">312 shows, 9,876 episodes.</p>
            </TabPanel>
            <TabPanel value="music">
              <p className="sc-copy">48,200 tracks.</p>
            </TabPanel>
          </Section>
        </Tabs>
      </div>
    </Demo>
  </LabSection>
);
SectionPage.displayName = 'SectionPage';

export { SectionPage };
