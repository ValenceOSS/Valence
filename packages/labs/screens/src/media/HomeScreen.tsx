import { Info } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { sayList } from '@ValenceI18n/sayList';
import { AgeRating } from '@ValenceLabs/core/components/AgeRating/AgeRating';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { MoodBackground } from '@ValenceLabs/core/components/MoodBackground/MoodBackground';
import { useArtworkLights } from '@ValenceLabs/core/components/MoodBackground/useArtworkLights';
import { Pagination } from '@ValenceLabs/core/components/Pagination/Pagination';
import { Rail } from '@ValenceLabs/core/components/Rail/Rail';
import { AppHeader } from '@ValenceLabs/screens/media/AppHeader';
import { FilmCard } from '@ValenceLabs/screens/media/FilmCard';
import type { HomeScreenProps } from '@ValenceLabs/screens/media/HomeScreen.types';
import { PlayButton } from '@ValenceLabs/screens/media/PlayButton';
import { runtimeText } from '@ValenceLabs/screens/media/runtimeText';
import './media.css';

const HomeScreen = ({
  featured,
  watching,
  added,
  director,
  profile,
  href,
  downloading,
  unread,
  onOpen,
  held = false,
  frame,
  children,
}: HomeScreenProps) => {
  const [page, setPage] = useState(0);
  const film = featured[page] ?? featured[0];
  const { lights } = useArtworkLights(film.backdrop);
  const seeAll = (
    <Link href={href} look="muted">
      {say('common.seeAll')}
    </Link>
  );
  return (
    <div ref={frame} className="screen-frame mx-frame" data-held={held || undefined} data-mood="">
      <MoodBackground lights={lights} drifting />
      <AppHeader
        place="home"
        href={href}
        profile={profile}
        downloading={downloading}
        unread={unread}
      />
      <main className="mx-main">
        <section
          className="mx-hero"
          aria-roledescription={say('screens.musicHome.musicFeature.carousel')}
          aria-label={say('screens.hero.featured')}
        >
          <img key={film.id} className="mx-hero-image" src={film.backdrop} alt="" />
          <div className="mx-hero-body">
            <h1 className="mx-hero-title">{film.title}</h1>
            <div className="mx-hero-meta">
              <AgeRating rating={film.rating} size="sm" />
              <span>{film.year}</span>
              <span aria-hidden="true">·</span>
              <span>{sayList(film.genres.slice(0, 2))}</span>
              <span aria-hidden="true">·</span>
              <span>{runtimeText(film.runtime)}</span>
              {film.quality.slice(0, 2).map((q) => (
                <Badge key={q} tone="outline">
                  {q}
                </Badge>
              ))}
            </div>
            <p className="mx-hero-synopsis">{film.synopsis}</p>
            <div className="mx-hero-actions">
              <PlayButton film={film} />
              <Button
                variant="glass"
                size="lg"
                icon={Info}
                onClick={onOpen === undefined ? undefined : () => onOpen(film)}
              >
                {say('common.moreInfo')}
              </Button>
            </div>
          </div>
          <div className="mx-hero-dots">
            <Pagination
              label={say('screens.hero.featured')}
              count={featured.length}
              page={page}
              onPageChange={setPage}
              names={featured.map((f) => f.title)}
              tone="overlay"
            />
          </div>
        </section>
        <div className="mx-shelves">
          <Rail title={say('common.continueWatching')} action={seeAll} cards="wide">
            {watching.map((f) => (
              <FilmCard key={f.id} film={f} shape="wide" onOpen={onOpen} />
            ))}
          </Rail>
          <Rail title={say('common.recentlyAdded')} action={seeAll} cards="poster" href={href}>
            {added.map((f) => (
              <FilmCard key={f.id} film={f} onOpen={onOpen} />
            ))}
          </Rail>
          <Rail
            title={say('labsScreens.directedByName', { name: director.name })}
            about={sayCount('labsScreens.count.filmsInYourLibrary', director.films.length)}
            cards="poster"
            count={director.films.length}
          >
            {director.films.map((f, at) => (
              <FilmCard key={`${f.id}-${at}`} film={f} onOpen={onOpen} />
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
