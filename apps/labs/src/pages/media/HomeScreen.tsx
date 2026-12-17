import { Info, Play } from '@keyline-icons/react/fill';
import { useState, type ReactNode, type Ref } from 'react';
import { AgeRating } from '@ValenceLabs/core/components/AgeRating/AgeRating';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Pagination } from '@ValenceLabs/core/components/Pagination/Pagination';
import { MoodBackground } from '@ValenceLabs/core/components/MoodBackground/MoodBackground';
import { useArtworkLights } from '@ValenceLabs/core/components/MoodBackground/useArtworkLights';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import { AppHeader } from './AppHeader';
import { FILMS } from './FILMS';
import { filmOf } from './filmOf';
import type { Film } from './Film.types';
import { FilmCard } from './FilmCard';
import './media.css';

const FEATURED = ['dune-part-two', 'interstellar', 'blade-runner-2049'].map(filmOf);
const WATCHING = FILMS.filter((f) => f.watched !== undefined);
const ADDED = [
  'oppenheimer',
  'arrival',
  'interstellar',
  'parasite',
  'the-dark-knight',
  'fight-club',
  'inception',
  'dune-part-two',
  'blade-runner-2049',
].map(filmOf);

const seeAll = (
  <Link href="#/screen-home" look="muted">
    See all
  </Link>
);

type HomeScreenProps = {
  onOpen?: ((film: Film) => void) | undefined;
  held?: boolean | undefined;
  frame?: Ref<HTMLDivElement> | undefined;
  children?: ReactNode | undefined;
};

const HomeScreen = ({ onOpen, held = false, frame, children }: HomeScreenProps) => {
  const [page, setPage] = useState(0);
  const film = FEATURED[page] ?? FEATURED[0]!;
  const { lights } = useArtworkLights(film.backdrop);
  return (
    <div ref={frame} className="screen-frame mx-frame" data-held={held || undefined} data-mood="">
      <MoodBackground lights={lights} drifting />
      <AppHeader place="home" />
      <main className="mx-main">
        <section className="mx-hero" aria-roledescription="carousel" aria-label="Featured">
          <img key={film.id} className="mx-hero-image" src={film.backdrop} alt="" />
          <div className="mx-hero-body">
            <h1 className="mx-hero-title">{film.title}</h1>
            <div className="mx-hero-meta">
              <AgeRating rating={film.rating} size="sm" />
              <span>{film.year}</span>
              <span aria-hidden="true">·</span>
              <span>{film.genres.slice(0, 2).join(', ')}</span>
              <span aria-hidden="true">·</span>
              <span>{film.runtime.replace(/^(\d+):(\d+):\d+$/u, '$1h $2m')}</span>
              {film.quality.slice(0, 2).map((q) => (
                <Badge key={q} tone="outline">
                  {q}
                </Badge>
              ))}
            </div>
            <p className="mx-hero-synopsis">{film.synopsis}</p>
            <div className="mx-hero-actions">
              <Button variant="primary" size="lg" icon={Play} progress={film.watched}>
                {film.position === undefined ? 'Play' : `Resume from ${film.position}`}
              </Button>
              <Button
                variant="glass"
                size="lg"
                icon={Info}
                onClick={onOpen === undefined ? undefined : () => onOpen(film)}
              >
                More info
              </Button>
            </div>
          </div>
          <div className="mx-hero-dots">
            <Pagination
              label="Featured"
              count={FEATURED.length}
              page={page}
              onPageChange={setPage}
              names={FEATURED.map((f) => f.title)}
              tone="overlay"
            />
          </div>
        </section>
        <div className="mx-shelves">
          <Rail title="Continue watching" action={seeAll} cards="wide">
            {WATCHING.map((f) => (
              <FilmCard key={f.id} film={f} shape="wide" onOpen={onOpen} />
            ))}
          </Rail>
          <Rail title="Recently added" action={seeAll} cards="poster" href="#/screen-home">
            {ADDED.map((f) => (
              <FilmCard key={f.id} film={f} onOpen={onOpen} />
            ))}
          </Rail>
          <Rail
            title="Directed by Denis Villeneuve"
            about="Four of his films are in your library."
            cards="poster"
            count={4}
          >
            {['dune-part-two', 'blade-runner-2049', 'arrival', 'dune-part-two']
              .map(filmOf)
              .map((f, i) => (
                <FilmCard key={`${f.id}-${i}`} film={f} onOpen={onOpen} />
              ))}
          </Rail>
        </div>
      </main>
      {children}
    </div>
  );
};
HomeScreen.displayName = 'HomeScreen';

export { HomeScreen };
