import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';

const FILMS = [
  { title: 'Dune: Part Two', year: '2024', tint: 'linear-gradient(160deg,#c98a4b,#3b2414)' },
  { title: 'Arrival', year: '2016', tint: 'linear-gradient(160deg,#8fa3b5,#1d2733)' },
  { title: 'Blade Runner 2049', year: '2017', tint: 'linear-gradient(160deg,#e07b39,#2a1430)' },
  { title: 'The Prestige', year: '2006', tint: 'linear-gradient(160deg,#9b8c6f,#1f1b14)' },
];

const SkeletonPage = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (ready) return undefined;
    const timer = setTimeout(() => setReady(true), 2200);
    return () => clearTimeout(timer);
  }, [ready]);
  return (
    <Section
      title="Skeleton"
      note="Skeleton holds the space something will take while it's still being fetched, so a page settles into place instead of jumping as each part lands. The caller shapes it, since only the caller knows what's coming: card corners by default, softer ones for a cover, a circle, or lines of text with the last one shorter. One shimmer sweeps across every skeleton on the page together, rather than each pulsing on its own; with less motion asked for they only breathe. A label makes it a status for screen readers; without one it's hidden, for when something nearby already says what's loading."
    >
      <Demo title="Shapes" wide>
        <div className="sk-row">
          <Skeleton width={120} height={72} />
          <Skeleton shape="soft" width={64} height={96} />
          <Skeleton shape="round" width={48} />
          <Skeleton shape="text" lines={3} width={240} />
        </div>
      </Demo>
      <Demo title="Loading into place" wide>
        <div className="sk-stack">
          <Button size="sm" variant="secondary" onClick={() => setReady(false)}>
            Load again
          </Button>
          <div className="sk-grid" aria-busy={!ready}>
            {FILMS.map((film) => (
              <div key={film.title} className="sk-card">
                {ready ? (
                  <div className="sk-cover" style={{ background: film.tint }} />
                ) : (
                  <Skeleton
                    shape="soft"
                    className="sk-cover"
                    label={film === FILMS[0] ? 'Loading recently added' : undefined}
                  />
                )}
                {ready ? (
                  <>
                    <p className="sk-title">{film.title}</p>
                    <p className="sk-meta">{film.year}</p>
                  </>
                ) : (
                  <Skeleton shape="text" lines={2} className="sk-words" />
                )}
              </div>
            ))}
          </div>
          <ul className="sk-list">
            {FILMS.slice(0, 3).map((film) => (
              <li key={film.title}>
                {ready ? (
                  <span className="sk-avatar" style={{ background: film.tint }} />
                ) : (
                  <Skeleton shape="round" width={36} />
                )}
                {ready ? (
                  <span className="sk-line">
                    <b>{film.title}</b>
                    <span>Added {film.year}</span>
                  </span>
                ) : (
                  <Skeleton shape="text" lines={2} className="sk-line" />
                )}
                {ready ? (
                  <Badge tone="success" soft>
                    Ready
                  </Badge>
                ) : (
                  <Skeleton width={64} height={24} />
                )}
              </li>
            ))}
          </ul>
        </div>
      </Demo>
    </Section>
  );
};
SkeletonPage.displayName = 'SkeletonPage';

export { SkeletonPage };
