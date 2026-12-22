import { Check } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { MediaTile } from '@ValenceLabs/core/components/MediaTile/MediaTile';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import { FILMS } from '@ValenceLabsSite/pages/media/FILMS';

const STANDINGS = [
  { label: 'In the library', tone: 'success' },
  { label: 'Requested', tone: 'info' },
  { label: 'Downloading', tone: 'working' },
  { label: 'Missing', tone: 'warning' },
] as const;

const ASKERS = ['Sam Okafor', 'Priya Natarajan', 'Leo Brandt'];

const MediaTilePage = () => {
  const [opened, setOpened] = useState<string | null>(null);
  const open = (title: string) => () => {
    setOpened(title);
  };

  return (
    <>
      <Section
        title="MediaTile"
        note="One title as a tile: its picture upright as a poster, flat as a still or square, its name and a line beneath. Short facts sit over the top of the picture, a mark of the caller's own in its corner, who it is for over its top and where it stands along its foot. The whole tile is the press target, and where the picture will not load its first letter stands in."
      >
        <p aria-live="polite" className="text-sm text-muted">
          {opened === null ? 'Press a tile.' : `Opened ${opened}`}
        </p>
        <Demo title="A shelf to ask from" wide>
          <div style={{ width: '100%' }}>
            <Rail title="Trending films" cards="poster">
              {FILMS.map((film, at) => {
                const standing = at % 3 === 0 ? undefined : STANDINGS[at % STANDINGS.length];

                return (
                  <MediaTile
                    key={film.id}
                    title={film.title}
                    subtitle={film.year.toString()}
                    picture={film.poster}
                    badges={standing === undefined ? [] : [standing]}
                    corner={
                      at === 1 ? (
                        <Badge size="xs" tone="success" icon={Check} label="Watched" />
                      ) : undefined
                    }
                    onPress={open(film.title)}
                  />
                );
              })}
            </Rail>
          </div>
        </Demo>
        <Demo title="On its way: wide, who asked, and how far along" wide>
          <div style={{ width: '100%' }}>
            <Rail title="Requested" cards="wide">
              {FILMS.slice(0, 6).map((film, at) => (
                <MediaTile
                  key={film.id}
                  shape="wide"
                  title={film.title}
                  subtitle={film.year.toString()}
                  picture={film.backdrop}
                  overlay={
                    <span className="flex items-center gap-1.5 rounded-full bg-void/60 py-0.5 ps-0.5 pe-2 text-xs text-white">
                      <Avatar name={ASKERS[at % ASKERS.length] ?? ''} size="xs" tooltip={false} />
                      Requested by {ASKERS[at % ASKERS.length]?.split(' ')[0]}
                    </span>
                  }
                  foot={
                    <Badge size="xs" tone={at % 2 === 0 ? 'working' : 'pending'}>
                      {at % 2 === 0 ? 'Downloading' : 'Waiting for a release'}
                    </Badge>
                  }
                  meter={at % 2 === 0 ? { value: 20 + at * 12, label: 'Downloaded' } : undefined}
                  onPress={open(film.title)}
                />
              ))}
            </Rail>
          </div>
        </Demo>
      </Section>
      <Section title="Shapes and sources">
        <Demo title="Search results, as a grid" wide>
          <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
            {FILMS.slice(0, 8).map((film, at) => (
              <MediaTile
                key={film.id}
                title={film.title}
                subtitle={film.year.toString()}
                picture={film.poster}
                badges={at === 2 ? [STANDINGS[0]] : []}
                foot={
                  at % 4 === 3 ? (
                    <Avatar
                      name="Harbour House"
                      initials="H"
                      colour="#e0a458"
                      size="xs"
                      label="From Harbour House"
                    />
                  ) : undefined
                }
                onPress={open(film.title)}
              />
            ))}
          </div>
        </Demo>
        <Demo title="Square, and a picture that will not load">
          <div className="grid w-full grid-cols-2 gap-4">
            <MediaTile
              shape="square"
              title="In Rainbows"
              subtitle="Radiohead"
              picture={FILMS[0]?.backdrop}
              onPress={open('In Rainbows')}
            />
            <MediaTile
              title="Untitled Project"
              subtitle="2027"
              picture="/missing-poster.webp"
              onPress={open('Untitled Project')}
            />
          </div>
        </Demo>
      </Section>
    </>
  );
};
MediaTilePage.displayName = 'MediaTilePage';

export { MediaTilePage };
