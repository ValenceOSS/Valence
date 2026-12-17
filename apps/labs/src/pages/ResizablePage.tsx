import { CodeBlock } from '@ValenceLabs/core/components/CodeBlock/CodeBlock';
import { Clock, Film, Folder, Heart, Home, MusicNote, Tv } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { ListFact } from '@ValenceLabs/core/components/ListFact/ListFact';
import { ListHeading } from '@ValenceLabs/core/components/ListHeading/ListHeading';
import { Resizable } from '@ValenceLabs/core/components/Resizable/Resizable';
import { Sidebar } from '@ValenceLabs/core/components/Sidebar/Sidebar';
import type { SidebarGroupData } from '@ValenceLabs/core/components/Sidebar/Sidebar.types';

const GROUPS: readonly SidebarGroupData[] = [
  {
    id: 'library',
    items: [
      { value: 'home', label: 'Home', icon: Home },
      { value: 'films', label: 'Films', icon: Film, count: 4 },
      { value: 'shows', label: 'Shows', icon: Tv, count: 12 },
      { value: 'music', label: 'Music', icon: MusicNote },
    ],
  },
  {
    id: 'yours',
    label: 'Yours',
    items: [
      { value: 'favourites', label: 'Favourites', icon: Heart },
      { value: 'continue', label: 'Continue watching', icon: Clock },
      { value: 'folders', label: 'Folders', icon: Folder, count: 2, urgent: true },
    ],
  },
];

const ResizablePage = () => {
  const [sidebar, setSidebar] = useState(220);
  const [place, setPlace] = useState('films');
  return (
    <Section
      title="Resizable"
      note="Point at a panel's edge and a pill shows to take hold of; held, it becomes a line that bows after the pointer the faster it moves. Pulled past either limit the panel stretches a little further, grudgingly, and springs back when you let go, leaving a fine straight line that fades. The edge answers the arrow keys, Home and End, and reads out its width. With canFold, pressing the edge without dragging folds the panel down to the edge alone and pressing again brings it back at the width it had, as Enter or Space do; dragging well past the narrowest folds it too. Folding, what it holds keeps its open width and is cut off rather than squeezed, so text doesn't wrap a word to a line, and it's out of reach of the keyboard until it opens."
    >
      <Demo title="A sidebar that folds, and a details panel" wide>
        <div className="rz-app">
          <Resizable
            label="Sidebar width"
            defaultWidth={220}
            minWidth={180}
            maxWidth={320}
            canFold
            onWidthChange={setSidebar}
            className="rz-side"
          >
            <Sidebar
              label="Library"
              groups={GROUPS}
              value={place}
              onNavigate={setPlace}
              className="rz-sidebar"
            />
          </Resizable>
          <main className="rz-main">
            <p className="rz-kicker">
              {GROUPS.flatMap((group) => group.items).find((item) => item.value === place)?.label}
            </p>
            <div className="rz-grid">
              {Array.from({ length: 12 }, (_, at) => (
                <span
                  key={at}
                  style={{
                    background: `linear-gradient(160deg,hsl(${(at * 37) % 360} 35% 55%),#141414)`,
                  }}
                />
              ))}
            </div>
            <p className="rz-width">Sidebar {sidebar}px</p>
          </main>
          <Resizable
            label="Details width"
            edge="start"
            defaultWidth={260}
            minWidth={220}
            maxWidth={380}
            className="rz-details"
          >
            <div className="rz-detail">
              <span className="rz-poster" />
              <h3>Arrival</h3>
              <ListHeading>2016 · 1h 56m</ListHeading>
              <ListFact label="Director">Denis Villeneuve</ListFact>
              <ListFact label="Video">4K · Dolby Vision</ListFact>
              <ListFact label="Audio">Atmos 7.1</ListFact>
            </div>
          </Resizable>
        </div>
      </Demo>
      <Demo title="In a card" wide>
        <Card padding="none" className="rz-card">
          <div className="rz-split">
            <Resizable label="Log list width" defaultWidth={240} minWidth={160} maxWidth={360}>
              <ol className="rz-logs">
                {[
                  'Scan started',
                  'Found 14 new files',
                  'Matched 12',
                  'Two need a look',
                  'Thumbnails made',
                  'Scan finished',
                ].map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ol>
            </Resizable>
            <CodeBlock
              className="rz-pre"
              look="flush"
              language="text"
              label="Scan log"
              marked={[[4, 5]]}
              code={
                '21:04:11 scan: /media/films\n21:04:12 found 14 new files\n21:04:19 matched 12 of 14\n21:04:19 unmatched: home-video-2019.mkv\n21:04:19 unmatched: clip.mp4\n21:04:31 thumbnails: 12 made\n21:04:31 done in 20s'
              }
            />
          </div>
        </Card>
      </Demo>
    </Section>
  );
};
ResizablePage.displayName = 'ResizablePage';

export { ResizablePage };
