import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import { FILMS } from '@ValenceLabsSite/pages/media/FILMS';
import { PosterTile } from '@ValenceLabsSite/pages/media/PosterTile';
import { StillTile } from '@ValenceLabsSite/pages/media/StillTile';
import '@ValenceLabsSite/pages/media/media.css';

const WATCHING = FILMS.filter((f) => f.watched !== undefined);

const RailPage = () => (
  <>
    <Section
      title="Rail"
      note="It is one titled row of a library that scrolls sideways, as many whole cards as fit, turned a page of whole cards at a time by arrows beside its title so a card is never cut down the middle. The arrows dim at either end rather than vanishing, so the header doesn't shift. The first time a row comes into view its heading rises in, then its cards one after another on the house bounce; reduced motion only fades them."
    >
      <Demo title="Posters" wide>
        <div style={{ width: '100%' }}>
          <Rail
            title="Recently added"
            cards="poster"
            action={
              <Link href="#/rail" look="muted">
                See all
              </Link>
            }
          >
            {FILMS.map((f) => (
              <PosterTile key={f.id} film={f} />
            ))}
          </Rail>
        </div>
      </Demo>
      <Demo title="Wide cards" wide>
        <div style={{ width: '100%' }}>
          <Rail title="Continue watching" cards="wide">
            {WATCHING.map((f) => (
              <StillTile key={f.id} film={f} />
            ))}
          </Rail>
        </div>
      </Demo>
    </Section>
    <Section title="Headings">
      <Demo title="A title that leads on, a count and a line about it" wide>
        <div style={{ width: '100%' }}>
          <Rail
            title="Directed by Denis Villeneuve"
            href="#/rail"
            count={4}
            about="Four of his films are in your library."
            cards="poster"
          >
            {FILMS.slice(0, 4).map((f) => (
              <PosterTile key={f.id} film={f} />
            ))}
          </Rail>
        </div>
      </Demo>
      <Demo title="Turned by dots" wide>
        <div style={{ width: '100%' }}>
          <Rail title="Featured" cards="wide" turns="dots">
            {FILMS.map((f) => (
              <StillTile key={f.id} film={f} />
            ))}
          </Rail>
        </div>
      </Demo>
    </Section>
  </>
);
RailPage.displayName = 'RailPage';

export { RailPage };
