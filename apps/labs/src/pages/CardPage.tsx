import {
  ArrowDown,
  ArrowUp,
  Info,
  MoreHorizontal,
  Pause,
  Plus,
  RefreshCw,
} from '@keyline-icons/react';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { ButtonContainer } from '@ValenceLabs/core/components/ButtonContainer/ButtonContainer';
import { ButtonSplit } from '@ValenceLabs/core/components/ButtonSplit/ButtonSplit';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { CardSparkline } from '@ValenceLabs/graphs/components/CardSparkline/CardSparkline';
import { CardStat } from '@ValenceLabs/graphs/components/CardStat/CardStat';
import { ShareBar } from '@ValenceLabs/core/components/ShareBar/ShareBar';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import './admin-lab.css';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { TabPanel } from '@ValenceLabs/core/components/TabPanel/TabPanel';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';

const FILMS = [
  { title: 'Dune: Part Two', year: '2024', tint: 'linear-gradient(160deg,#c98a4b,#3b2414)' },
  { title: 'Arrival', year: '2016', tint: 'linear-gradient(160deg,#8fa3b5,#1d2733)' },
  { title: 'Blade Runner 2049', year: '2017', tint: 'linear-gradient(160deg,#e07b39,#2a1430)' },
];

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

const CardPage = () => {
  const [range, setRange] = useState<string | null>('week');
  const [chosen, setChosen] = useState('');
  const [atOnce, setAtOnce] = useState('4');
  return (
    <>
      <Section
        title="Card"
        note="Card is one surface in several finishes. The default shell is the house's two layers: a tinted frame holding the title and actions, with a raised face set into it carrying the content, so a table inside can run to its edges. Raised is a single lifted surface, glass floats over artwork and lets it through, well is set into whatever it sits on for a list or chart that should read as one thing, and plain draws nothing. Given onPress the whole card is a button underneath, lifting on hover and pressing in; highlighted rings a block that needs looking at. Tabs sit in the shell under the title row, so the face holds only what the chosen tab shows."
      >
        <Demo title="Shell, with title and actions" wide>
          <div className="cd-grid">
            <Card
              title="Storage"
              actions={<Button variant="ghost" size="xs" icon={RefreshCw} label="Refresh" />}
            >
              <div className="cd-figure">
                <b>3.2 TB</b>
                <span>of 4 TB used</span>
              </div>
              <Progress label="Storage used" value={80} tone="warning" full thin />
            </Card>
            <Card title="Streams right now">
              <div className="cd-figure">
                <b>4</b>
                <span>2 transcoding</span>
              </div>
            </Card>
            <Card
              title="Libraries"
              actions={<Button variant="ghost" size="xs" icon={Plus} label="Add a library" />}
              highlighted
            >
              <div className="cd-figure">
                <b>6</b>
                <span>One needs looking at</span>
              </div>
            </Card>
          </div>
        </Demo>
        <Demo title="Tabs under the heading" wide>
          <Tabs defaultValue="jobs">
            <Card
              className="cd-full"
              title="Jobs & logs"
              actions={
                <>
                  <span className="cd-status">0 running · 0 waiting</span>
                  <Button size="sm" variant="secondary" icon={Pause}>
                    <ButtonContainer>
                      Pause<span className="cd-muted"> · {atOnce} at a time</span>
                      <ButtonSplit label="How many at a time">
                        <DropdownRadioGroup
                          value={atOnce}
                          onValueChange={(v: string) => setAtOnce(v)}
                        >
                          {['1', '2', '4', '8'].map((n) => (
                            <DropdownRadioItem key={n} value={n} closeOnClick>
                              {n} at a time
                            </DropdownRadioItem>
                          ))}
                        </DropdownRadioGroup>
                      </ButtonSplit>
                    </ButtonContainer>
                  </Button>
                </>
              }
              tabs={
                <TabList label="Jobs & logs" look="underline" size="sm">
                  <Tab value="jobs">Jobs</Tab>
                  <Tab value="logs">Logs</Tab>
                  <Tab value="health">Health</Tab>
                  <Tab value="schedule">Run & schedule</Tab>
                </TabList>
              }
              padding="none"
            >
              <TabPanel value="jobs">
                <ul className="cd-rows">
                  <li>
                    <span>Scan Films</span>
                    <span>Finished 2 minutes ago</span>
                    <Badge tone="success" soft>
                      Done
                    </Badge>
                  </li>
                  <li>
                    <span>Fetch artwork</span>
                    <span>Finished 9 minutes ago</span>
                    <Badge tone="success" soft>
                      Done
                    </Badge>
                  </li>
                  <li>
                    <span>Transcode Arrival</span>
                    <span>Failed at 42%</span>
                    <Badge tone="error" soft>
                      Failed
                    </Badge>
                  </li>
                </ul>
              </TabPanel>
              <TabPanel value="logs">
                <ul className="cd-rows">
                  <li>
                    <span>12:04:11</span>
                    <span>Scanner started on /media/films</span>
                    <Badge>Info</Badge>
                  </li>
                  <li>
                    <span>12:04:39</span>
                    <span>214 new titles found</span>
                    <Badge>Info</Badge>
                  </li>
                </ul>
              </TabPanel>
              <TabPanel value="health">
                <ul className="cd-rows">
                  <li>
                    <span>Database</span>
                    <span>Responding in 3 ms</span>
                    <Badge tone="success" soft>
                      Healthy
                    </Badge>
                  </li>
                  <li>
                    <span>Transcoder</span>
                    <span>GPU in use</span>
                    <Badge tone="success" soft>
                      Healthy
                    </Badge>
                  </li>
                </ul>
              </TabPanel>
              <TabPanel value="schedule">
                <ul className="cd-rows">
                  <li>
                    <span>Scan libraries</span>
                    <span>Every night at 3:00</span>
                    <Badge tone="pending" soft>
                      Next in 14h
                    </Badge>
                  </li>
                </ul>
              </TabPanel>
            </Card>
          </Tabs>
        </Demo>
        <Demo title="Tabs in a card" wide>
          <div className="cd-grid cd-grid-2">
            <Tabs defaultValue="week">
              <Card
                title="Watched"
                actions={
                  <TabList label="Period" look="segmented" size="xs">
                    <Tab value="week">Week</Tab>
                    <Tab value="month">Month</Tab>
                    <Tab value="year">Year</Tab>
                  </TabList>
                }
              >
                <TabPanel value="week">
                  <div className="cd-figure">
                    <b>14h</b>
                    <span>12 films, 9 episodes</span>
                  </div>
                </TabPanel>
                <TabPanel value="month">
                  <div className="cd-figure">
                    <b>61h</b>
                    <span>40 films, 52 episodes</span>
                  </div>
                </TabPanel>
                <TabPanel value="year">
                  <div className="cd-figure">
                    <b>702h</b>
                    <span>388 films, 610 episodes</span>
                  </div>
                </TabPanel>
              </Card>
            </Tabs>
            <Tabs defaultValue="up-next">
              <Card padding="none">
                <div className="cd-tabbar">
                  <TabList label="Queue" look="underline" size="sm" fill>
                    <Tab value="up-next">Up next</Tab>
                    <Tab value="history">History</Tab>
                    <Tab value="downloads">Downloads</Tab>
                  </TabList>
                </div>
                <TabPanel value="up-next">
                  <ul className="cd-rows">
                    <li>
                      <span>Severance</span>
                      <span>S2 E4</span>
                      <Badge>Next</Badge>
                    </li>
                    <li>
                      <span>Shōgun</span>
                      <span>S1 E7</span>
                      <Badge tone="pending" soft>
                        New
                      </Badge>
                    </li>
                  </ul>
                </TabPanel>
                <TabPanel value="history">
                  <ul className="cd-rows">
                    <li>
                      <span>Arrival</span>
                      <span>Yesterday</span>
                      <Badge tone="success" soft>
                        Watched
                      </Badge>
                    </li>
                    <li>
                      <span>The Prestige</span>
                      <span>Monday</span>
                      <Badge tone="success" soft>
                        Watched
                      </Badge>
                    </li>
                  </ul>
                </TabPanel>
                <TabPanel value="downloads">
                  <ul className="cd-rows">
                    <li>
                      <span>Dune: Part Two</span>
                      <span>18.4 GB</span>
                      <Badge tone="working" shine soft>
                        Downloading
                      </Badge>
                    </li>
                  </ul>
                </TabPanel>
              </Card>
            </Tabs>
          </div>
        </Demo>
        <Demo title="A table running to the face’s edges" wide>
          <Card
            title="Recent activity"
            padding="none"
            actions={<Button variant="ghost" size="xs" icon={MoreHorizontal} label="More" />}
            className="cd-wide"
          >
            <ul className="cd-rows">
              <li>
                <span>Dune: Part Two</span>
                <span>Living room</span>
                <Badge tone="success" soft>
                  Direct play
                </Badge>
              </li>
              <li>
                <span>Arrival</span>
                <span>Bedroom TV</span>
                <Badge tone="working" shine soft>
                  Transcoding
                </Badge>
              </li>
              <li>
                <span>The Prestige</span>
                <span>Phone</span>
                <Badge tone="pending" soft>
                  Buffering
                </Badge>
              </li>
            </ul>
          </Card>
        </Demo>
        <Demo title="Raised, well and plain" wide>
          <div className="cd-grid">
            <Card look="raised" title="Raised">
              <p className="cd-copy">One lifted surface, for a card standing on the page.</p>
            </Card>
            <Card look="raised" title="With a well inside">
              <Card look="well" padding="sm">
                <p className="cd-copy">
                  Set into the card, for a list or chart that reads as one thing.
                </p>
              </Card>
            </Card>
            <Card look="plain" title="Plain" padding="sm">
              <p className="cd-copy">No surface, just the heading and spacing.</p>
            </Card>
          </div>
        </Demo>
        <Demo title="Glass over artwork" wide>
          <div className="cd-art">
            <Card look="glass" padding="sm" className="cd-glass">
              <p className="cd-glass-title">Dune: Part Two</p>
              <Progress shape="wave" label="Playback" value={42} full thin />
            </Card>
          </div>
        </Demo>
        <Demo title="Pressable" wide>
          <div className="cd-posters">
            {FILMS.map((film) => (
              <Card
                key={film.title}
                look="raised"
                padding="none"
                onPress={() => setChosen(film.title)}
                label={`${film.title}, ${film.year}`}
              >
                <span className="cd-cover" style={{ background: film.tint }} />
                <span className="cd-caption">
                  <b>{film.title}</b>
                  <span>{film.year}</span>
                </span>
              </Card>
            ))}
          </div>
          <p className="cd-copy">{chosen === '' ? 'Press a film.' : `Chose ${chosen}.`}</p>
        </Demo>
      </Section>
      <Section
        title="Stats"
        note="CardStat tells one reading big inside a shell card, with a line under it and a CardSparkline of its recent history at the end, drawn in the reading's own colour; the info button sits in the card's actions. A lg CardSparkline is a chart for a whole card. How a disk or quota is shared out is a ShareBar, from Graphs."
      >
        <Demo title="Server readings" wide>
          <div className="ad-stats">
            <Card title="CPU" actions={about('CPU')}>
              <CardStat
                value="1%"
                detail="12 cores · 3.4 GHz"
                trend={wave(40, 2, 1, 1)}
                trendMax={100}
                trendLabel="CPU over the last minute"
                tone="accent"
              />
            </Card>
            <Card title="Memory" actions={about('memory')}>
              <CardStat
                value="34%"
                detail="10.9 of 32 GB"
                trend={wave(40, 34, 2, 2)}
                trendMax={60}
                trendLabel="Memory over the last minute"
                tone="success"
              />
            </Card>
            <Card title="Graphics" actions={about('graphics')}>
              <CardStat
                value="18%"
                detail="NVIDIA RTX 3060 · 2 encodes"
                trend={wave(40, 18, 9, 3)}
                trendMax={100}
                trendLabel="Graphics over the last minute"
                tone="warning"
              />
            </Card>
          </div>
        </Demo>
        <Demo title="A reading with two figures" wide>
          <div className="ad-stats ad-stats-1">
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
                trend={wave(40, 80, 50, 4)}
                trendLabel="Network over the last minute"
                tone="info"
              />
            </Card>
          </div>
        </Demo>
        <Demo title="A chart for the whole card" wide>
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
              </div>
              <CardSparkline
                label="Server load over the last 7 days"
                points={wave(84, 28, 22, 5)}
                max={100}
                size="lg"
                tone="accent"
              />
            </div>
          </Card>
        </Demo>
        <Demo title="Disk usage" wide>
          <Card
            title="Disk usage"
            actions={
              <>
                <Button variant="ghost" size="xs" icon={RefreshCw} label="Rescan" />
                <Button variant="secondary" size="xs">
                  Manage
                </Button>
              </>
            }
          >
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
          </Card>
        </Demo>
      </Section>
    </>
  );
};
CardPage.displayName = 'CardPage';

export { CardPage };
