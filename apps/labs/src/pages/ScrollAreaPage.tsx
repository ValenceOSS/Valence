import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ScrollArea } from '@ValenceLabs/core/components/ScrollArea/ScrollArea';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';

const EPISODES = Array.from({ length: 16 }, (_, at) => ({
  number: at + 1,
  title:
    [
      'Pilot',
      'The Glass Hour',
      'Northbound',
      'A Quiet Room',
      'Static',
      'Crossings',
      'Low Tide',
      'The Long Way',
      'Ember',
      'Undertow',
      'Paper Moons',
      'Signal',
      'Harbour',
      'Lanterns',
      'Last Light',
      'Afterwards',
    ][at] ?? 'Episode',
  minutes: 42 + ((at * 7) % 19),
}));

const FILMS = [
  'Dune: Part Two',
  'Arrival',
  'Blade Runner 2049',
  'The Prestige',
  'Sicario',
  'Prisoners',
  'Enemy',
  'Incendies',
  'Interstellar',
  'Memento',
];
const TINTS = [
  '#c98a4b',
  '#8fa3b5',
  '#e07b39',
  '#9b8c6f',
  '#c2a36b',
  '#6f8b9b',
  '#b38a5a',
  '#8b6f9b',
  '#5a7fb3',
  '#9b6f6f',
];
const CHIPS = [
  'All',
  'Films',
  'Shows',
  'Music',
  'Audiobooks',
  'Podcasts',
  'Home videos',
  'Live TV',
  'Recordings',
  'Photos',
  'Collections',
];

const ScrollAreaPage = () => (
  <Section
    title="ScrollArea"
    note="ScrollArea is built on Base UI's ScrollArea. An edge fades into nothing only where there's more to scroll to, so a list cut off by its height says so and one that fits shows no fade at all. Up and down, Valence's slim scrollbar shows while you're over it or scrolling. Sideways, the scrollbar stays in view so it can be dragged or clicked without a trackpad, and a mouse wheel turned over the row scrolls it sideways. The thumb thickens under the pointer and again while held, so a drag is felt to take. A label names it as a region; disabled holds it still."
  >
    <Demo title="Up and down" wide>
      <div className="sa-row">
        <Card title="Season 1" padding="none" className="sa-card">
          <ScrollArea label="Season 1 episodes" maxHeight={320}>
            <ol className="sa-episodes">
              {EPISODES.map((episode) => (
                <li key={episode.number}>
                  <span>{episode.number}</span>
                  <b>{episode.title}</b>
                  <em>{episode.minutes}m</em>
                </li>
              ))}
            </ol>
          </ScrollArea>
        </Card>
        <Card title="Fits, so no fade" padding="none" className="sa-card">
          <ScrollArea label="Season 2 episodes" maxHeight={320}>
            <ol className="sa-episodes">
              {EPISODES.slice(0, 4).map((episode) => (
                <li key={episode.number}>
                  <span>{episode.number}</span>
                  <b>{episode.title}</b>
                  <em>{episode.minutes}m</em>
                </li>
              ))}
            </ol>
          </ScrollArea>
        </Card>
      </div>
    </Demo>
    <Demo title="Sideways" wide>
      <div className="sa-wide">
        <ScrollArea direction="horizontal" label="Recently added" contentClassName="sa-shelf">
          {FILMS.map((film, at) => (
            <div key={film} className="sa-poster">
              <span
                style={{ background: `linear-gradient(160deg,${TINTS[at] ?? '#888'},#141414)` }}
              />
              <p>{film}</p>
            </div>
          ))}
        </ScrollArea>
        <ScrollArea direction="horizontal" label="Filters" fade={40}>
          <ToggleGroup label="Show" size="sm" defaultValue="All">
            {CHIPS.map((chip) => (
              <Toggle key={chip} value={chip}>
                {chip}
              </Toggle>
            ))}
          </ToggleGroup>
        </ScrollArea>
        <ScrollArea direction="horizontal" label="Held still" disabled>
          <ToggleGroup label="Show" size="sm" defaultValue="All" disabled>
            {CHIPS.map((chip) => (
              <Toggle key={chip} value={chip}>
                {chip}
              </Toggle>
            ))}
          </ToggleGroup>
        </ScrollArea>
      </div>
    </Demo>
  </Section>
);
ScrollAreaPage.displayName = 'ScrollAreaPage';

export { ScrollAreaPage };
