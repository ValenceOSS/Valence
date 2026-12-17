import { Pause } from '@keyline-icons/react/fill';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { RailCard } from '@ValenceLabs/core/components/RailCard/RailCard';
import { FILMS } from '@ValenceLabsSite/pages/media/FILMS';
import { filmOf } from '@ValenceLabsSite/pages/media/filmOf';
import { FilmCard } from '@ValenceLabsSite/pages/media/FilmCard';
import { PosterTile } from '@ValenceLabsSite/pages/media/PosterTile';
import { StillTile } from '@ValenceLabsSite/pages/media/StillTile';
import { TitleDetails } from '@ValenceLabsSite/pages/media/TitleDetails';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import '@ValenceLabsSite/pages/media/media.css';

const WATCHING = FILMS.filter((f) => f.watched !== undefined);
const dune = filmOf('dune-part-two');

const RailCardPage = () => (
  <>
    <Section
      title="RailCard"
      note="Rest a pointer on a card in a row and its picture opens out of the resting card into a wide preview, with the details rising beneath; move away and it folds back into the card. It waits a beat before opening, so a pointer crossing a row doesn't open everything it passes, and opens the next one straight away while one is already open. Its grown width never drops below 400px, so the actions always fit. A keyboard, a finger and reduced motion keep the resting card, which still opens the title."
    >
      <Demo title="A poster that grows" wide>
        <div style={{ width: 170 }}>
          <RailCard
            picture={dune.backdrop}
            pictureActions={
              <Button
                variant="glass"
                size="sm"
                icon={Pause}
                label="Pause preview"
                tooltip={false}
              />
            }
            details={<TitleDetails film={dune} />}
          >
            <PosterTile film={dune} />
          </RailCard>
        </div>
      </Demo>
      <Demo title="A wide card that grows" wide>
        <div style={{ width: 300 }}>
          <RailCard picture={dune.backdrop} details={<TitleDetails film={dune} />}>
            <StillTile film={dune} />
          </RailCard>
        </div>
      </Demo>
    </Section>
    <Section title="In a row">
      <Demo title="Recently added" wide>
        <div style={{ width: '100%' }}>
          <Rail title="Recently added" cards="poster">
            {FILMS.map((f) => (
              <FilmCard key={f.id} film={f} />
            ))}
          </Rail>
        </div>
      </Demo>
      <Demo title="Continue watching" wide>
        <div style={{ width: '100%' }}>
          <Rail title="Continue watching" cards="wide">
            {WATCHING.map((f) => (
              <FilmCard key={f.id} film={f} shape="wide" />
            ))}
          </Rail>
        </div>
      </Demo>
    </Section>
  </>
);
RailCardPage.displayName = 'RailCardPage';

export { RailCardPage };
